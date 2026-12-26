export function preferences() {
  let prefs;
  try {
    prefs = JSON.parse(localStorage.getItem("meetup.preferences"));
  } catch {
    /* default settings */
  }
  return {
    camera: prefs?.camera !== false,
    mic: prefs?.mic !== false,
    reactions: prefs?.reactions !== false,
  };
}
