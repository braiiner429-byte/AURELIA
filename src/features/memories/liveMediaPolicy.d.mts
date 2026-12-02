export type LiveDisplayableMedia = {
  moderation_status?: string;
  consent_accepted?: boolean;
  allow_big_screen?: boolean;
};

export function filterLiveDisplayableMedia<T extends LiveDisplayableMedia>(items: T[]): T[];
