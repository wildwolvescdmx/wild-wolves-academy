/**
 * Wild Wolves CDMX (Carmen Serdán OS)
 * Role Normalization & Access Evaluation System
 * Single Source of Truth for frontend, backend, and portal authorization.
 */

export type AppRole =
  | 'owner_admin'
  | 'superadmin'
  | 'admin'
  | 'coach'
  | 'head_coach'
  | 'club_athlete'
  | 'external_athlete'
  | 'student'
  | 'external_coach'
  | 'guardian'
  | 'parent'
  | 'guest';

export interface UserRoleContext {
  role: AppRole;
  email: string;
  isOwnerAdmin: boolean;
  canAccessSuperAdmin: boolean;
  canAccessCoach: boolean;
  canAccessStudent: boolean;
  canAccessGuardian: boolean;
  badgeLabelES: string;
}

const OWNER_SUPERADMIN_ROLES = new Set<string>([
  'owner_admin',
  'superadmin',
  'admin',
  'master_hq',
]);

const OWNER_EMAILS = new Set<string>([
  'wildwolvescdmx@gmail.com',
  'ricardo@wildwolves.mx',
  'director@wildwolves.mx',
  'carlos@wildwolves.mx',
]);

const COACH_ROLES = new Set<string>([
  'coach',
  'head_coach',
  'external_coach',
  'coach_pending',
]);

export function normalizeRole(rawRole: string | null | undefined, email: string = ''): AppRole {
  const cleanEmail = email.toLowerCase().trim();
  const cleanRole = (rawRole || '').toLowerCase().trim();

  // Email-based hard elevation for Academy founder/director
  if (OWNER_EMAILS.has(cleanEmail)) {
    return 'owner_admin';
  }

  if (OWNER_SUPERADMIN_ROLES.has(cleanRole)) {
    return 'owner_admin';
  }

  if (COACH_ROLES.has(cleanRole)) {
    return 'coach';
  }

  if (cleanRole === 'guardian' || cleanRole === 'parent') {
    return 'parent';
  }

  if (cleanRole === 'external_athlete') {
    return 'external_athlete';
  }

  if (cleanRole === 'club_athlete' || cleanRole === 'student') {
    return 'club_athlete';
  }

  return cleanRole ? (cleanRole as AppRole) : 'guest';
}

export function evaluateRoleAccess(rawRole: string | null | undefined, email: string = ''): UserRoleContext {
  const role = normalizeRole(rawRole, email);
  const isOwnerAdmin = role === 'owner_admin' || OWNER_EMAILS.has(email.toLowerCase().trim());
  const isCoach = isOwnerAdmin || role === 'coach' || role === 'head_coach';

  let badgeLabelES = 'Invitado';
  if (isOwnerAdmin) {
    badgeLabelES = '👑 Dueño / SuperAdmin';
  } else if (isCoach) {
    badgeLabelES = '📋 Coach Titular';
  } else if (role === 'parent' || role === 'guardian') {
    badgeLabelES = '👨‍👩‍👧 Padre / Tutor';
  } else if (role === 'club_athlete' || role === 'student') {
    badgeLabelES = '🏀 Alumno Club';
  } else if (role === 'external_athlete') {
    badgeLabelES = '🌎 Atleta Externo';
  }

  return {
    role,
    email: email.toLowerCase().trim(),
    isOwnerAdmin,
    canAccessSuperAdmin: isOwnerAdmin,
    canAccessCoach: isCoach,
    canAccessStudent: true, // Everyone can view learning material
    canAccessGuardian: isOwnerAdmin || role === 'parent' || role === 'guardian',
    badgeLabelES,
  };
}
