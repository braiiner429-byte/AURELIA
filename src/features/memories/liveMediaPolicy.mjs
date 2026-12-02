/** Fail closed unless approval, explicit consent, and screen authorization are all present. */
export function filterLiveDisplayableMedia(items) {
  return items.filter((item) => item.moderation_status === 'approved'
    && item.consent_accepted === true
    && item.allow_big_screen === true);
}
