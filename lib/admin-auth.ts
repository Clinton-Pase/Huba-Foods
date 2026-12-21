import "server-only";

import { adminAuth } from "@/lib/firebase-admin";

export async function verifyAdmin(request: Request) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization.slice(7);
  const adminUid = process.env.ADMIN_UID;

  if (!adminUid) {
    return null;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(
      token,
      true
    );

    if (decoded.uid !== adminUid) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}