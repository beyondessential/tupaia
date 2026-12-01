import { ReactElement } from 'react';
import { render } from '@tupaia/test-utils/browser';
import { AppProviders } from './AppProviders';

const customRender = (ui: ReactElement) => render(ui, { wrapper: AppProviders });

export { customRender as render };
