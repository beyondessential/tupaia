/**
 * @returns A proxy of `targetInstance` whose property lookups prefer `extendingClassInstance`,
 * falling back to `targetInstance` for anything the extension does not (truthily) define.
 */
export const createClassExtendingProxy = <T extends object>(
  targetInstance: T,
  extendingClassInstance: object,
): T => {
  return new Proxy(targetInstance, {
    get(target, prop) {
      const extension = Reflect.get(extendingClassInstance, prop);
      if (extension) {
        return extension;
      }
      return Reflect.get(target, prop);
    },
  });
};
