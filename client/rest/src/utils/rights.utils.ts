export const WORKFLOW_RIGHTS = {
  /** Basic access to view homeworks */
  HOMEWORKS_ACCESS: "homeworks.view",

  /** Right to create a homework notebook */
  HOMEWORKS_CREATE: "homeworks.create",
} as const;

export const RESOURCE_RIGHTS = {
  /** Manager rights on a shared homework resource */
  MANAGER: "homeworks.manager",

  /** Contributor rights on a shared homework resource */
  CONTRIB: "homeworks.contrib",

  /** Read rights on a shared homework resource */
  READ: "homeworks.read",
} as const;
