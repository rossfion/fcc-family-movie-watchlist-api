import jwt from "jsonwebtoken";

export function signToken(payload) {
    const secret = process.env.JWT_SECRET || "super-secret-jwt-key";
    return jwt.sign(payload, secret, { expiresIn: "1d" });
}

export function verifyToken(token) {
    const secret = process.env.JWT_SECRET || "super-secret-jwt-key";
    try {
        return jwt.verify(token, secret);
    } catch {
        return null;
    }
}
