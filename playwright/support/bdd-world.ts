import { After, AfterAll, Before, BeforeAll, setDefaultTimeout, setWorldConstructor, World, type IWorldOptions } from '@cucumber/cucumber';
import { chromium, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { environment } from '../config/environment';

setDefaultTimeout(60_000);
let sharedBrowser: Browser | undefined;

export class BddWorld extends World {
  browser!: Browser;
  context!: BrowserContext;
  page!: Page;
  component = '';
  constructor(options: IWorldOptions) { super(options); }
}
setWorldConstructor(BddWorld);

BeforeAll(async function () {
  sharedBrowser = await chromium.launch();
});

Before(async function (this: BddWorld, scenario) {
  const componentTag = scenario.pickle.tags.find(tag => tag.name.startsWith('@component_'))?.name.replace('@component_', '') ?? 'Application';
  this.component = componentTag.replace(/([a-z])([A-Z])/g, '$1 $2');
  if (!sharedBrowser) throw new Error('BDD browser was not started.');
  this.browser = sharedBrowser;
  this.context = await this.browser.newContext({
    baseURL: environment.baseUrl,
    viewport: { width: 1440, height: 900 },
  });
  this.page = await this.context.newPage();
});

After(async function (this: BddWorld) {
  if (!this.page) return;
  if (this.result?.status === 'FAILED') {
    await this.attach(await this.page.screenshot(), 'image/png');
  }
  await this.context.close();
});

AfterAll(async function () {
  await sharedBrowser?.close();
  sharedBrowser = undefined;
});
