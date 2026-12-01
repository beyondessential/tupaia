/// <reference lib="dom" />
/**
 * Rendering React components in Vitest browser mode.
 *
 * `vitest-browser-react` needs React 18 or later; this does the same for React 16, with
 * `ReactDOM.render`. Swap it for `vitest-browser-react` once the frontends are on React 18.
 */
import { createElement, type ComponentType, type ReactElement, type ReactNode } from 'react';
import { render as renderToDom, unmountComponentAtNode } from 'react-dom';
import { act } from 'react-dom/test-utils';
import { page, type Locator } from 'vitest/browser';

export interface RenderOptions {
  /** Component to wrap the rendered element in, e.g. context providers */
  wrapper?: ComponentType<{ children: ReactNode }>;
}

export interface RenderResult {
  /** The element the component is rendered into */
  container: HTMLElement;
  /** Locator scoped to `container` */
  locator: Locator;
  rerender: (ui: ReactElement) => void;
  unmount: () => void;
}

const mountedContainers = new Set<HTMLElement>();

/**
 * Renders `ui` into a new element appended to the document body. Query it with `page.getBy…`, or
 * `locator` to stay within it. Rendered components are unmounted after each test.
 */
export const render = (ui: ReactElement, { wrapper }: RenderOptions = {}): RenderResult => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  mountedContainers.add(container);

  const wrap = (element: ReactElement) =>
    wrapper ? createElement(wrapper, { children: element }) : element;

  act(() => {
    renderToDom(wrap(ui), container);
  });

  return {
    container,
    locator: page.elementLocator(container),
    rerender: newUi => {
      act(() => {
        renderToDom(wrap(newUi), container);
      });
    },
    unmount: () => {
      act(() => {
        unmountComponentAtNode(container);
      });
      container.remove();
      mountedContainers.delete(container);
    },
  };
};

export interface RenderHookResult<Result, Props> {
  /** `result.current` is the hook’s latest return value */
  result: { current: Result };
  rerender: (props?: Props) => void;
  unmount: () => void;
}

/** Calls `hook` inside a component, for testing hooks. */
export const renderHook = <Result, Props = undefined>(
  hook: (props: Props) => Result,
  { initialProps, wrapper }: RenderOptions & { initialProps?: Props } = {},
): RenderHookResult<Result, Props> => {
  const result = { current: undefined as Result };
  const HookProbe = ({ hookProps }: { hookProps: Props }) => {
    result.current = hook(hookProps);
    return null;
  };

  const { rerender, unmount } = render(
    createElement(HookProbe, { hookProps: initialProps as Props }),
    { wrapper },
  );

  return {
    result,
    rerender: props => rerender(createElement(HookProbe, { hookProps: props as Props })),
    unmount,
  };
};

/** Unmounts every component rendered with `render` or `renderHook` */
export const cleanup = () => {
  for (const container of mountedContainers) {
    act(() => {
      unmountComponentAtNode(container);
    });
    container.remove();
  }
  mountedContainers.clear();
};
