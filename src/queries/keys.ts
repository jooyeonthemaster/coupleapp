export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    session: () => [...queryKeys.auth.all, 'session'] as const,
    profile: (userId: string) => [...queryKeys.auth.all, 'profile', userId] as const,
  },

  couple: {
    all: ['couple'] as const,
    detail: (coupleId: string) => [...queryKeys.couple.all, 'detail', coupleId] as const,
    partner: (coupleId: string) => [...queryKeys.couple.all, 'partner', coupleId] as const,
    inviteCode: (coupleId: string) => [...queryKeys.couple.all, 'inviteCode', coupleId] as const,
  },

  pet: {
    all: ['pet'] as const,
    detail: (coupleId: string) => [...queryKeys.pet.all, 'detail', coupleId] as const,
    personality: (petId: string) => [...queryKeys.pet.all, 'personality', petId] as const,
    shop: (category?: string) => [...queryKeys.pet.all, 'shop', category ?? 'all'] as const,
    userItems: (userId: string) => [...queryKeys.pet.all, 'userItems', userId] as const,
  },

  mystic: {
    all: ['mystic'] as const,
    bazi: (userId: string) => [...queryKeys.mystic.all, 'bazi', userId] as const,
    destiny: (userId: string) => [...queryKeys.mystic.all, 'destiny', userId] as const,
    dailyFortune: (userId: string, date: string) =>
      [...queryKeys.mystic.all, 'dailyFortune', userId, date] as const,
    tarot: (userId: string) => [...queryKeys.mystic.all, 'tarot', userId] as const,
    faceReading: (userId: string) => [...queryKeys.mystic.all, 'faceReading', userId] as const,
    palmReading: (userId: string) => [...queryKeys.mystic.all, 'palmReading', userId] as const,
    mbti: (userId: string) => [...queryKeys.mystic.all, 'mbti', userId] as const,
  },

  records: {
    all: ['records'] as const,
    diaries: (coupleId: string) => [...queryKeys.records.all, 'diaries', coupleId] as const,
    diariesPage: (coupleId: string, page: number) =>
      [...queryKeys.records.all, 'diaries', coupleId, 'page', page] as const,
    calendar: (coupleId: string, start: string, end: string) =>
      [...queryKeys.records.all, 'calendar', coupleId, start, end] as const,
    photos: (coupleId: string) => [...queryKeys.records.all, 'photos', coupleId] as const,
    photosPage: (coupleId: string, page: number) =>
      [...queryKeys.records.all, 'photos', coupleId, 'page', page] as const,
    timeCapsules: (coupleId: string) =>
      [...queryKeys.records.all, 'timeCapsules', coupleId] as const,
    bucketList: (coupleId: string) =>
      [...queryKeys.records.all, 'bucketList', coupleId] as const,
  },

  communication: {
    all: ['communication'] as const,
    messages: (coupleId: string) =>
      [...queryKeys.communication.all, 'messages', coupleId] as const,
    messagesPage: (coupleId: string, page: number) =>
      [...queryKeys.communication.all, 'messages', coupleId, 'page', page] as const,
    dailyQuestion: (date: string) =>
      [...queryKeys.communication.all, 'dailyQuestion', date] as const,
    balanceGame: (date: string) =>
      [...queryKeys.communication.all, 'balanceGame', date] as const,
  },

  conflict: {
    all: ['conflict'] as const,
    list: (coupleId: string) => [...queryKeys.conflict.all, 'list', coupleId] as const,
    detail: (conflictId: string) => [...queryKeys.conflict.all, 'detail', conflictId] as const,
  },

  reports: {
    all: ['reports'] as const,
    weekly: (coupleId: string, weekStart: string) =>
      [...queryKeys.reports.all, 'weekly', coupleId, weekStart] as const,
    monthly: (coupleId: string, month: string) =>
      [...queryKeys.reports.all, 'monthly', coupleId, month] as const,
    dailyMissions: (coupleId: string, userId: string, date: string) =>
      [...queryKeys.reports.all, 'dailyMissions', coupleId, userId, date] as const,
  },
} as const;
