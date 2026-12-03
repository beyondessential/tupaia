/** Form fields whose current value is `value`, like Testing Library’s `*ByDisplayValue` queries */
export const getFieldsWithDisplayValue = (value: string) =>
  [...document.querySelectorAll<HTMLInputElement>('input, select, textarea')].filter(
    field => field.value === value,
  );

const normalise = (text: string) => text.replace(/\s+/g, ' ').trim();

/**
 * Elements whose own text (their child text nodes, not their descendants’) is `text`, like
 * Testing Library’s `*ByText` queries. Vitest’s `getByText` matches an element’s whole text
 * content instead, so wouldn’t match e.g. a label followed by a required-field `<span>*</span>`.
 */
export const getElementsWithOwnText = (text: string) =>
  [...document.body.querySelectorAll('*')].filter(
    element =>
      normalise(
        [...element.childNodes]
          .filter(node => node.nodeType === Node.TEXT_NODE)
          .map(node => node.textContent)
          .join(''),
      ) === text,
  );
