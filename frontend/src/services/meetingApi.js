import apiClient from "./apiClient";

const authHeaders = (token) => ({
  headers: { Authorization: `Bearer ${token}` },
});

export const getMeetingHistory = async (token) => {
  if (!token) return [];

  const response = await apiClient.get("/get_all_activity", authHeaders(token));
  return response.data?.meetings ?? response.data ?? [];
};

export const saveMeetingToHistory = async (
  token,
  meetingCode,
  meetingTitle,
) => {
  if (!token || !meetingCode) return null;

  const response = await apiClient.post(
    "/add_to_activity",
    { meeting_code: meetingCode, meeting_title: meetingTitle },
    authHeaders(token),
  );
  return response.data ?? null;
};

export const meetingExists = async (meetingCode) => {
  const response = await apiClient.get(
    `/meeting_exists/${encodeURIComponent(meetingCode)}`,
  );
  return Boolean(response.data?.exists);
};
export async function createMeeting(token, title) {
  const { data } = await apiClient.post(
    "/rooms",
    { meeting_title: title },
    authHeaders(token),
  );
  return data.meeting.meeting_code;
}
export const endMeeting = (token, code) =>
  apiClient.post(
    "/rooms/" + encodeURIComponent(code) + "/end",
    {},
    authHeaders(token),
  );
