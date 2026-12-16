// À placer après authMiddleware : req.user est alors renseigné à partir du JWT.
const STAFF_ROLES = ["veterinaire", "assistant"];

const forbidden = (res) => res.status(403).json({ error: "Droits insuffisants" });

export const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) return forbidden(res);
  next();
};

// Personnel soignant : vétérinaire et assistant.
export const requireStaff = requireRole(...STAFF_ROLES);

// Personnel soignant, ou la personne elle-même (accès à son propre compte, identifié par :id).
export const requireSelfOrStaff = (req, res, next) => {
  if (!req.user) return forbidden(res);
  const isStaff = STAFF_ROLES.includes(req.user.role);
  const isSelf = req.user.user_id === Number(req.params.id);
  if (!isStaff && !isSelf) return forbidden(res);
  next();
};
