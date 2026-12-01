import type { TransformTable } from '../../transform';

export const buildRows = () => {
  return (table: TransformTable) => table.getRows();
};
