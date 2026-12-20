import 'reflect-metadata';
import { Body, CanActivate, Controller, ExecutionContext, Get, HttpException, HttpStatus, Injectable, Module, Param, Post, Req, UseGuards } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import helmet from 'helmet';
import { randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { type LocalData, type Role, type StoredRecord, readLocalData, writeLocalData } from './local-store.js';
import { Prisma, type EntityRecord } from './generated/prisma/client.js';
import { PrismaService } from './prisma.service.js';

const ROLE_VALUES = ['Super Admin', 'Admin', 'Project Manager', 'Product Manager', 'QA Lead', 'QA Engineer', 'Developer', 'Viewer'] as const;
const ENTITY_VALUES = ['project', 'rfc', 'user-story', 'requirement', 'test-case', 'test-run', 'bug', 'document', 'comment', 'link', 'release', 'approval', 'risk'] as const;
type EntityType = typeof ENTITY_VALUES[number];
type Session = { sub: string; workspaceId: string; role: Role };
const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(12).max(256) });
const entitySchema = z.object({ workspaceId: z.string().uuid(), projectId: z.string().uuid().nullable().optional(), title: z.string().trim().min(1).max(160), status: z.string().trim().min(1).max(80), payload: z.record(z.string(), z.unknown()).default({}) });

function assertEntity(value: string): EntityType {
  if (!ENTITY_VALUES.includes(value as EntityType)) throw new HttpException('Unsupported entity type.', HttpStatus.NOT_FOUND);
  return value as EntityType;
}
function verifyPassword(password: string, stored: string) {
  const [algorithm, salt, hash] = stored.split('$');
  if (algorithm !== 'scrypt' || !salt || !hash) return false;
  const derived = scryptSync(password, Buffer.from(salt, 'base64'), 64);
  const expected = Buffer.from(hash, 'base64');
  return expected.length === derived.length && timingSafeEqual(expected, derived);
}

@Injectable()
class DatabaseService {
  private writeQueue: Promise<void> = Promise.resolve();
  constructor(private readonly prisma: PrismaService) {}
  async storageStatus() { return this.prisma.client ? (await this.prisma.ping(), 'postgresql') : 'local-file'; }
  async findLogin(email: string) {
    if (this.prisma.client) {
      const user = await this.prisma.client.appUser.findFirst({ where: { email: { equals: email, mode: 'insensitive' }, active: true }, include: { memberships: true } });
      const member = user?.memberships[0];
      return user && member ? { user: { id: user.id, email: user.email, displayName: user.displayName, passwordHash: user.passwordHash, active: user.active, createdAt: user.createdAt.toISOString() }, member: { workspaceId: member.workspaceId, userId: member.userId, role: member.role as Role } } : null;
    }
    const data = await readLocalData();
    const user = data.users.find(candidate => candidate.active && candidate.email.toLowerCase() === email.toLowerCase());
    const member = user && data.memberships.find(candidate => candidate.userId === user.id);
    return user && member ? { user, member } : null;
  }
  private mapRecord(record: EntityRecord): StoredRecord { return { id: record.id, workspaceId: record.workspaceId, projectId: record.projectId, entityType: record.entityType, title: record.title, status: record.status, payload: record.payload as Record<string, unknown>, createdBy: record.createdBy, updatedBy: record.updatedBy, createdAt: record.createdAt.toISOString(), updatedAt: record.updatedAt.toISOString() }; }
  async read(workspaceId?: string) {
    if (!this.prisma.client) return readLocalData();
    const scope = workspaceId ? { workspaceId } : {};
    const [records, audits] = await Promise.all([
      this.prisma.client.entityRecord.findMany({ where: scope, orderBy: { updatedAt: 'desc' } }),
      this.prisma.client.auditEvent.findMany({ where: scope, orderBy: { createdAt: 'desc' }, take: 500 }),
    ]);
    return { version: 1 as const, users: [], workspaces: [], memberships: [], records: records.map(record => this.mapRecord(record)), audits: audits.map(audit => ({ id: audit.id, workspaceId: audit.workspaceId, actorId: audit.actorId, entityId: audit.entityId, action: audit.action, before: audit.before, after: audit.after, createdAt: audit.createdAt.toISOString() })) };
  }
  async saveRecord(type: EntityType, id: string | null, body: z.infer<typeof entitySchema>, user: Session) {
    if (!this.prisma.client) {
      let result: StoredRecord | undefined;
      await this.write(data => {
        const existing = id ? data.records.find(record => record.id === id && record.workspaceId === user.workspaceId && record.entityType === type) : undefined;
        if (id && !existing) throw new HttpException('Record not found.', HttpStatus.NOT_FOUND);
        const now = new Date().toISOString();
        result = existing ? { ...existing, projectId: body.projectId ?? null, title: body.title, status: body.status, payload: body.payload, updatedBy: user.sub, updatedAt: now } : { id: randomUUID(), workspaceId: user.workspaceId, projectId: body.projectId ?? null, entityType: type, title: body.title, status: body.status, payload: body.payload, createdBy: user.sub, updatedBy: user.sub, createdAt: now, updatedAt: now };
        if (existing) data.records[data.records.indexOf(existing)] = result; else data.records.push(result);
        data.audits.push({ id: randomUUID(), workspaceId: user.workspaceId, actorId: user.sub, entityId: result.id, action: existing ? 'updated' : 'created', before: existing?.payload ?? null, after: body, createdAt: now });
      });
      return { id: result!.id };
    }
    return this.prisma.client.$transaction(async tx => {
      const existing = id ? await tx.entityRecord.findFirst({ where: { id, workspaceId: user.workspaceId, entityType: type } }) : null;
      if (id && !existing) throw new HttpException('Record not found.', HttpStatus.NOT_FOUND);
      const values = { projectId: body.projectId ?? null, title: body.title, status: body.status, payload: body.payload as Prisma.InputJsonValue, updatedBy: user.sub };
      const result = existing
        ? await tx.entityRecord.update({ where: { id: existing.id }, data: values })
        : await tx.entityRecord.create({ data: { ...values, workspaceId: user.workspaceId, entityType: type, createdBy: user.sub } });
      await tx.auditEvent.create({ data: { workspaceId: user.workspaceId, actorId: user.sub, entityId: result.id, action: existing ? 'updated' : 'created', before: existing?.payload ?? Prisma.JsonNull, after: body as Prisma.InputJsonValue } });
      return { id: result.id };
    });
  }
  async write(mutator: (data: LocalData) => void) {
    let release!: () => void;
    const previous = this.writeQueue;
    this.writeQueue = new Promise<void>(resolve => { release = resolve; });
    await previous;
    try { const data = await this.read(); mutator(data); await writeLocalData(data); return data; }
    finally { release(); }
  }
}

@Injectable()
class AuthService {
  constructor(private readonly database: DatabaseService, private readonly jwt: JwtService) {}
  async login(input: unknown) {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) throw new HttpException('Enter a valid email and password (minimum 12 characters).', HttpStatus.BAD_REQUEST);
    const identity = await this.database.findLogin(parsed.data.email);
    if (!identity || !verifyPassword(parsed.data.password, identity.user.passwordHash)) throw new HttpException('Invalid credentials.', HttpStatus.UNAUTHORIZED);
    const { user, member } = identity;
    const payload: Session = { sub: user.id, workspaceId: member.workspaceId, role: member.role };
    return { accessToken: await this.jwt.signAsync(payload), tokenType: 'Bearer', expiresIn: '15m' };
  }
}

@Injectable()
class JwtGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ headers: { authorization?: string }; user?: Session }>();
    const token = request.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) throw new HttpException('Bearer token required.', HttpStatus.UNAUTHORIZED);
    try { request.user = await this.jwt.verifyAsync<Session>(token); return true; }
    catch { throw new HttpException('Invalid or expired session.', HttpStatus.UNAUTHORIZED); }
  }
}

@Controller('health')
class HealthController {
  constructor(private readonly database: DatabaseService) {}
  @Get() async health() { const storage = await this.database.storageStatus(); return { status: 'ok', service: 'pf360-api', storage, at: new Date().toISOString() }; }
}

@Controller('auth')
class AuthController { constructor(private readonly auth: AuthService) {} @Post('login') login(@Body() body: unknown) { return this.auth.login(body); } }

function dashboardRecords(data: LocalData, user: Session) {
  return data.records.filter(record => record.workspaceId === user.workspaceId);
}
function isOpen(record: StoredRecord) {
  return !['closed', 'approved', 'passed', 'deployed', 'cancelled'].includes(record.status.toLowerCase());
}
function priority(record: StoredRecord) {
  const value = record.payload.priority;
  return typeof value === 'string' ? value : 'Medium';
}
function dueDate(record: StoredRecord) {
  const value = record.payload.dueDate ?? record.payload.date;
  return typeof value === 'string' ? value : null;
}
function groupBy<T>(items: T[], key: (item: T) => string) {
  return items.reduce<Record<string, T[]>>((groups, item) => { const name = key(item); (groups[name] ??= []).push(item); return groups; }, {});
}

const WRITE_PERMISSIONS: Record<Role, readonly EntityType[]> = {
  'Super Admin': ENTITY_VALUES,
  Admin: ENTITY_VALUES,
  'Project Manager': ['project', 'rfc', 'user-story', 'requirement', 'document', 'link', 'release', 'approval', 'risk', 'comment'],
  'Product Manager': ['project', 'rfc', 'user-story', 'requirement', 'document', 'link', 'release', 'approval', 'risk', 'comment'],
  'QA Lead': ['test-case', 'test-run', 'bug', 'document', 'link', 'approval', 'comment'],
  'QA Engineer': ['test-case', 'test-run', 'bug', 'document', 'link', 'comment'],
  Developer: ['test-run', 'bug', 'document', 'link', 'comment'],
  Viewer: [],
};

@Controller('dashboard')
@UseGuards(JwtGuard)
class DashboardController {
  constructor(private readonly database: DatabaseService) {}
  private async records(user: Session) { return dashboardRecords(await this.database.read(user.workspaceId), user); }
  @Get('summary') async summary(@Req() request: { user: Session }) {
    const records = await this.records(request.user);
    const count = (type: string, predicate: (record: StoredRecord) => boolean = () => true) => records.filter(record => record.entityType === type && predicate(record)).length;
    const openBugs = records.filter(record => record.entityType === 'bug' && isOpen(record));
    const testCases = records.filter(record => record.entityType === 'test-case');
    const passed = testCases.filter(record => record.status.toLowerCase() === 'passed').length;
    const now = new Date();
    return { workspaceId: request.user.workspaceId, generatedAt: now.toISOString(), activeProjects: count('project', isOpen), openRfcs: count('rfc', isOpen), uatInProgress: testCases.filter(record => ['uat', 'in progress'].includes(record.status.toLowerCase())).length, totalTestCases: testCases.length, passRate: testCases.length ? Math.round((passed / testCases.length) * 100) : 0, openBugs: openBugs.length, criticalBugs: openBugs.filter(record => ['critical', 'high'].includes(priority(record).toLowerCase())).length, pendingApprovals: records.filter(record => ['pending approval', 'pending', 'review'].includes(record.status.toLowerCase())).length, upcomingReleases: records.filter(record => record.entityType === 'release' && isOpen(record)).length, blockedItems: records.filter(record => record.status.toLowerCase() === 'blocked').length, overdueItems: records.filter(record => { const due = dueDate(record); return due !== null && new Date(due) < now && isOpen(record); }).length };
  }
  @Get('project-health') async projectHealth(@Req() request: { user: Session }) {
    const records = await this.records(request.user); const projects = records.filter(record => record.entityType === 'project'); const now = new Date();
    return projects.map(project => { const linked = records.filter(record => record.projectId === project.id); const overdue = linked.filter(record => { const due = dueDate(record); return due !== null && new Date(due) < now && isOpen(record); }).length; const critical = linked.filter(record => record.entityType === 'bug' && isOpen(record) && ['critical', 'high'].includes(priority(record).toLowerCase())).length; const blocked = linked.filter(record => record.status.toLowerCase() === 'blocked').length; const complete = linked.length ? Math.round((linked.filter(record => !isOpen(record)).length / linked.length) * 100) : 0; return { projectId: project.id, project: project.title, completion: complete, overdueItems: overdue, criticalBugs: critical, blockers: blocked, health: critical || overdue || blocked ? 'Red' : complete >= 50 ? 'Green' : 'Amber' }; });
  }
  @Get('rfc-statistics') async rfcStatistics(@Req() request: { user: Session }) { const records = (await this.records(request.user)).filter(record => record.entityType === 'rfc'); return { total: records.length, open: records.filter(isOpen).length, byStatus: groupBy(records, record => record.status) }; }
  @Get('uat-statistics') async uatStatistics(@Req() request: { user: Session }) { const records = (await this.records(request.user)).filter(record => record.entityType === 'test-case'); const byStatus = groupBy(records, record => record.status); const passed = records.filter(record => record.status.toLowerCase() === 'passed').length; return { total: records.length, passed, failed: records.filter(record => record.status.toLowerCase() === 'failed').length, blocked: records.filter(record => record.status.toLowerCase() === 'blocked').length, notExecuted: records.filter(record => ['draft', 'ready', 'not executed'].includes(record.status.toLowerCase())).length, passRate: records.length ? Math.round((passed / records.length) * 100) : 0, byStatus }; }
  @Get('bug-statistics') async bugStatistics(@Req() request: { user: Session }) { const records = (await this.records(request.user)).filter(record => record.entityType === 'bug'); return { total: records.length, open: records.filter(isOpen).length, byPriority: groupBy(records, priority), byStatus: groupBy(records, record => record.status) }; }
  @Get('release-statistics') async releaseStatistics(@Req() request: { user: Session }) { const records = (await this.records(request.user)).filter(record => record.entityType === 'release'); return { total: records.length, active: records.filter(isOpen).length, scheduled: records.filter(record => record.status.toLowerCase() === 'scheduled').length }; }
  @Get('approval-statistics') async approvalStatistics(@Req() request: { user: Session }) { const records = await this.records(request.user); const approvals = records.filter(record => ['pending approval', 'pending'].includes(record.status.toLowerCase())); return { pending: approvals.length, items: approvals.map(record => ({ id: record.id, title: record.title, entityType: record.entityType, status: record.status, updatedAt: record.updatedAt })) }; }
  @Get('workload') async workload(@Req() request: { user: Session }) { const records = await this.records(request.user); const mine = records.filter(record => record.updatedBy === request.user.sub && isOpen(record)); return { assignedToMe: mine.length, items: mine.map(record => ({ id: record.id, title: record.title, entityType: record.entityType, status: record.status, priority: priority(record), dueDate: dueDate(record) })) }; }
  @Get('risks') async risks(@Req() request: { user: Session }) { const records = await this.records(request.user); return records.filter(record => record.entityType === 'rfc' && ['critical', 'high'].includes(priority(record).toLowerCase()) && isOpen(record)).map(record => ({ id: record.id, title: record.title, priority: priority(record), status: record.status, projectId: record.projectId, owner: record.updatedBy, mitigation: record.payload.mitigation ?? null })); }
  @Get('activity-feed') async activity(@Req() request: { user: Session }) { const data = await this.database.read(request.user.workspaceId); return data.audits.filter(audit => audit.workspaceId === request.user.workspaceId).sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(0,50); }
  @Get('notifications') async notifications(@Req() request: { user: Session }) { const records = await this.records(request.user); const now = new Date(); return records.flatMap(record => { const due = dueDate(record); if (record.entityType === 'bug' && isOpen(record) && ['critical', 'high'].includes(priority(record).toLowerCase())) return [{ level: 'Critical', type: 'bug', recordId: record.id, message: `Critical bug open: ${record.title}` }]; if (record.status.toLowerCase() === 'blocked') return [{ level: 'Warning', type: 'blocked', recordId: record.id, message: `Blocked item: ${record.title}` }]; if (due && new Date(due) < now && isOpen(record)) return [{ level: 'Warning', type: 'overdue', recordId: record.id, message: `Deadline missed: ${record.title}` }]; return []; }); }
}

@Controller('api')
@UseGuards(JwtGuard)
class EntityController {
  constructor(private readonly database: DatabaseService) {}
  @Get(':type') async list(@Param('type') type: string, @Req() request: { user: Session }) {
    const entityType = assertEntity(type);
    return (await this.database.read(request.user.workspaceId)).records.filter(record => record.workspaceId === request.user.workspaceId && record.entityType === entityType).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  @Post(':type') async create(@Param('type') type: string, @Body() body: unknown, @Req() request: { user: Session }) { return this.write(assertEntity(type), null, body, request.user); }
  @Post(':type/:id') async update(@Param('type') type: string, @Param('id') id: string, @Body() body: unknown, @Req() request: { user: Session }) { return this.write(assertEntity(type), id, body, request.user); }
  private async write(type: EntityType, id: string | null, body: unknown, user: Session) {
    if (!WRITE_PERMISSIONS[user.role]?.includes(type)) throw new HttpException(`${user.role} cannot create or update ${type} records.`, HttpStatus.FORBIDDEN);
    const parsed = entitySchema.safeParse(body);
    if (!parsed.success) throw new HttpException(parsed.error.issues.map(issue => issue.message).join(' '), HttpStatus.BAD_REQUEST);
    if (parsed.data.workspaceId !== user.workspaceId) throw new HttpException('Workspace boundary violation.', HttpStatus.FORBIDDEN);
    return this.database.saveRecord(type, id, parsed.data, user);
  }
}

@Module({ imports: [JwtModule.register({ secret: process.env.JWT_SECRET ?? 'not-valid-for-production', signOptions: { expiresIn: '15m' } })], controllers: [HealthController, AuthController, DashboardController, EntityController], providers: [PrismaService, DatabaseService, AuthService, JwtGuard] })
class AppModule {}

async function bootstrap() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET (at least 32 characters) is required.');
  if (process.env.NODE_ENV === 'production' && !process.env.DATABASE_URL) throw new Error('DATABASE_URL is required in production; file storage is development-only.');
  const allowedOrigins = (process.env.WEB_ORIGIN ?? '').split(',').map(origin => origin.trim()).filter(Boolean);
  if (process.env.NODE_ENV === 'production' && allowedOrigins.length === 0) throw new Error('WEB_ORIGIN must list the exact allowed production web origin(s).');
  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  app.enableCors({ origin: allowedOrigins.length ? allowedOrigins : false, credentials: true });
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 4000), '0.0.0.0');
}
void bootstrap();
