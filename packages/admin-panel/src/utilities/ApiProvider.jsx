import React, { createContext, useContext } from 'react';

const APIContext = createContext(null);

export const ApiProvider = ({ children, api }) => (
  <APIContext.Provider value={api}>{children}</APIContext.Provider>
);

export const useApiContext = () => useContext(APIContext);
