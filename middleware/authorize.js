export function authorizeModification (req, res, next) {
  const { role, id } = req.user;
  const targetUserId = req.params.userId;

  // Allow if the user is a parent
  if (role === "parent") {
    return next();
  }

  // Allow if the user is a child targeting their own ID
  // String() ensures safe comparison if one is a number and the other is a string
  if (role === "child" && String(id) === String(targetUserId)) {
    return next();
  }

  // Deny all other cases
  return res.status(403).json({ "error": "Access denied" });
}
