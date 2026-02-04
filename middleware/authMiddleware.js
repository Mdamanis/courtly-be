const jwt = require('jsonwebtoken');

exports.verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader?.split(' ')[1];
  
  if (!token) {
    console.warn(`[AUTH] No token in ${req.method} ${req.path}`);
    return res.status(403).json({ message: "Token tidak ditemukan" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    console.log(`[AUTH] Token verified for user ${decoded.id} on ${req.method} ${req.path}`);
    next();
  } catch (err) {
    console.error(`[AUTH] Token verification failed on ${req.path}:`, err.message);
    return res.status(401).json({ message: "Token tidak valid" });
  }
};

// Alias for verifyToken
exports.authenticateToken = exports.verifyToken;

// Middleware khusus untuk mengecek Role
exports.isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: "Akses ditolak, butuh role Admin" });
  next();
};

exports.isMitra = (req, res, next) => {
  try {
    if (!req.user) {
      console.error(`[ROLE] No req.user on ${req.path}`);
      return res.status(403).json({ message: "User tidak ditemukan" });
    }
    if (req.user.role !== 'mitra') {
      console.warn(`[ROLE] User ${req.user.id} denied mitra access (role: ${req.user.role})`);
      return res.status(403).json({ message: "Akses ditolak, butuh role Mitra" });
    }
    console.log(`[ROLE] User ${req.user.id} authorized as mitra on ${req.path}`);
    next();
  } catch (err) {
    console.error(`[ROLE] Error in isMitra middleware:`, err.message);
    return res.status(500).json({ message: "Role check error: " + err.message });
  }
};

// Alias for isMitra
exports.checkMitraRole = exports.isMitra;

// Alias for isAdmin
exports.checkAdminRole = exports.isAdmin;