'use client';

import { useLayoutEffect, useRef } from 'react';
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, List, ListOrdered, Type, Underline } from 'lucide-react';
import './rich-text-editor.css';

export const RICH_TEXT_PREFIX = '__PF_RICH_V1__';

const escapeHtml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function cleanRichHtml(value: string): string {
  if (typeof DOMParser === 'undefined') return escapeHtml(value);
  const document = new DOMParser().parseFromString(value, 'text/html');
  const allowed = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'P', 'DIV', 'BR', 'SPAN']);
  const clean = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return escapeHtml(node.textContent ?? '');
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const element = node as HTMLElement;
    const children = Array.from(node.childNodes).map(clean).join('');
    if (node.nodeName === 'FONT') {
      const sizes: Record<string, string> = { '1': '10px', '2': '13px', '3': '16px', '4': '18px', '5': '24px', '6': '32px', '7': '48px' };
      return `<span style="font-size:${sizes[element.getAttribute('size') ?? '3'] ?? '16px'}">${children}</span>`;
    }
    if (!allowed.has(element.tagName)) return children;
    const tag = element.tagName.toLowerCase();
    const styles: string[] = [];
    if (tag === 'span' && /^\d+(px|pt)$/.test(element.style.fontSize)) styles.push(`font-size:${element.style.fontSize}`);
    if ((tag === 'div' || tag === 'p') && ['left', 'center', 'right', 'justify'].includes(element.style.textAlign)) styles.push(`text-align:${element.style.textAlign}`);
    const style = styles.length ? ` style="${styles.join(';')}"` : '';
    return tag === 'br' ? '<br>' : `<${tag}${style}>${children}</${tag}>`;
  };
  return Array.from(document.body.childNodes).map(clean).join('');
}

export function richTextPlain(value: string | undefined): string {
  if (!value?.startsWith(RICH_TEXT_PREFIX)) return value ?? '';
  if (typeof DOMParser === 'undefined') return value.slice(RICH_TEXT_PREFIX.length).replace(/<[^>]*>/g, '');
  const document = new DOMParser().parseFromString(cleanRichHtml(value.slice(RICH_TEXT_PREFIX.length)), 'text/html');
  return document.body.innerText || document.body.textContent || '';
}

export function RichTextDisplay({ value, className }: { value: string; className?: string }) {
  const html = value.startsWith(RICH_TEXT_PREFIX)
    ? cleanRichHtml(value.slice(RICH_TEXT_PREFIX.length))
    : escapeHtml(value).replaceAll('\n', '<br>');
  return <div className={className ?? 'rich-text-display'} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function RtmRichEditor({ value, onChange, label, editorRef }: { value: string; onChange: (value: string) => void; label: string; editorRef?: { current: HTMLDivElement | null } }) {
  const editor = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef('');
  const emit = () => {
    if (!editor.current) return;
    const next = RICH_TEXT_PREFIX + cleanRichHtml(editor.current.innerHTML);
    lastEmitted.current = next;
    onChange(next);
  };
  useLayoutEffect(() => {
    const element = editor.current;
    if (!element) return;
    if (value === lastEmitted.current) {
      lastEmitted.current = '';
      return;
    }
    const html = value.startsWith(RICH_TEXT_PREFIX) ? cleanRichHtml(value.slice(RICH_TEXT_PREFIX.length)) : escapeHtml(value).replaceAll('\n', '<br>');
    if (element.innerHTML !== html) element.innerHTML = html;
  }, [value]);
  const command = (name: string) => {
    editor.current?.focus();
    document.execCommand(name, false);
    emit();
  };
  return <>
    <div className="rtm-rich-toolbar" role="toolbar" aria-label={`${label} formatting`}>
      <button type="button" title="Bold" aria-label="Bold" onMouseDown={event => event.preventDefault()} onClick={() => command('bold')}><Bold size={15}/></button>
      <button type="button" title="Italic" aria-label="Italic" onMouseDown={event => event.preventDefault()} onClick={() => command('italic')}><Italic size={15}/></button>
      <button type="button" title="Underline" aria-label="Underline" onMouseDown={event => event.preventDefault()} onClick={() => command('underline')}><Underline size={15}/></button>
      <span className="rtm-rich-divider"/>
      <button type="button" title="Bulleted list" aria-label="Bulleted list" onMouseDown={event => event.preventDefault()} onClick={() => command('insertUnorderedList')}><List size={15}/></button>
      <button type="button" title="Numbered list" aria-label="Numbered list" onMouseDown={event => event.preventDefault()} onClick={() => command('insertOrderedList')}><ListOrdered size={15}/></button>
      <span className="rtm-rich-divider"/>
      <button type="button" title="Align left" aria-label="Align left" onMouseDown={event => event.preventDefault()} onClick={() => command('justifyLeft')}><AlignLeft size={15}/></button>
      <button type="button" title="Align center" aria-label="Align center" onMouseDown={event => event.preventDefault()} onClick={() => command('justifyCenter')}><AlignCenter size={15}/></button>
      <button type="button" title="Align right" aria-label="Align right" onMouseDown={event => event.preventDefault()} onClick={() => command('justifyRight')}><AlignRight size={15}/></button>
      <label className="rtm-rich-size-control" title="Text size"><Type size={15} aria-hidden="true"/><select aria-label="Text size" defaultValue="3" onChange={event => { editor.current?.focus(); document.execCommand('fontSize', false, event.target.value); emit(); }}><option value="2">Small</option><option value="3">Normal</option><option value="5">Large</option><option value="7">Huge</option></select></label>
    </div>
    <div ref={element => { editor.current = element; if (editorRef) editorRef.current = element; }} className="rtm-rich-editor" role="textbox" aria-label={label} aria-multiline="true" contentEditable suppressContentEditableWarning onInput={emit}/>
  </>;
}
