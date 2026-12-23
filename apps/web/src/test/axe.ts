import axe from 'axe-core';

export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const AXE_OPTIONS: axe.RunOptions = {
  runOnly: { type: 'tag', values: [...WCAG_TAGS, 'best-practice'] },
  rules: { 'color-contrast': { enabled: false }, 'label-content-name-mismatch': { enabled: true } },
};

const NAMED_FROM_CONTENT_SELECTOR = [
  'button',
  'a[href]',
  'summary',
  ...['button', 'link', 'tab', 'menuitem', 'option', 'checkbox', 'radio', 'switch'].map((role) => `[role="${role}"]`),
]
  .map((selector) => `${selector}[aria-label]`)
  .join(', ');

interface ILabelInNameMismatch {
  label: string;
  visibleText: string;
}

const normalizeText = (text: string): string => text.replace(/\s+/g, ' ').trim().toLowerCase();

const collectVisibleText = (node: Node): string => {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (!(node instanceof Element)) return '';
  if (node.getAttribute('aria-hidden') === 'true' || node.hasAttribute('hidden')) return '';
  return Array.from(node.childNodes, collectVisibleText).join(' ');
};

const findLabelInNameMismatches = (): ILabelInNameMismatch[] =>
  Array.from(document.body.querySelectorAll(NAMED_FROM_CONTENT_SELECTOR)).flatMap((element) => {
    const label = element.getAttribute('aria-label') ?? '';
    const visibleText = normalizeText(collectVisibleText(element));
    return visibleText === '' || normalizeText(label).includes(visibleText) ? [] : [{ label, visibleText }];
  });

export const expectNoAxeViolations = async (): Promise<void> => {
  const { violations } = await axe.run(document.body, AXE_OPTIONS);
  expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
  expect(findLabelInNameMismatches()).toEqual([]);
};
