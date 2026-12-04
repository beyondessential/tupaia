type WindowWithGa = Window & {
  ga: (...args: any[]) => void;
};

const ga = ((window as unknown) as WindowWithGa).ga || (() => {});

if (!((window as unknown) as WindowWithGa).ga) {
  console.warn('Google Analytics library not found');
}

export const gaEvent = (category: string, action: string, label?: string) =>
  ga('send', 'event', category, action, label);

export default ga;
