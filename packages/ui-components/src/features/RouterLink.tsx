import React, { type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom-v6';

interface RouterLinkProps extends Record<string, any> {
  to: LinkProps['to'];
  children?: ReactNode;
}

export const RouterLink = ({ to, modal, children, ...props }: RouterLinkProps) => {
  return (
    <Link to={to} {...props}>
      {children}
    </Link>
  );
};
