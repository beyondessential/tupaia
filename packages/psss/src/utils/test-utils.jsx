import React from 'react';
import { render } from '@tupaia/test-utilities/browser';
import { AppProviders } from '../AppProviders';
import { store } from '../store/store';

const Providers = ({ children }) => <AppProviders store={store}>{children}</AppProviders>;

const customRender = ui => render(ui, { wrapper: Providers });

export { customRender as render };
