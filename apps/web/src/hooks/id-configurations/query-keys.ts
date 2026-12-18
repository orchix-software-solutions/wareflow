export const idConfigKeys = {
  all: ["id-configurations"] as const,
  lists: () => [...idConfigKeys.all, "list"] as const,
  detail: (module: string) => [...idConfigKeys.all, "detail", module] as const,
};
