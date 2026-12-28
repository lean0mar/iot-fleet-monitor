export type SessionRecord = {
  username: string;
  expiresAt: string;
};

export type Credentials = {
  username: string;
  password: string;
};

export type OpenedSession = {
  token: string;
  session: SessionRecord;
};
