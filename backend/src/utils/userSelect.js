// The user fields that are safe to return to clients. Always pass this as
// `select` when reading users so the password hash can never leak by accident.
export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
};
