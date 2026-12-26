const presentMeeting = (meeting) => ({
  meeting_code: meeting.meetingCode,
  meeting_title: meeting.meetingTitle,
  created_by_name: meeting.createdByName,

  active_members: meeting.activeMembers ?? 0,
  attendees_count: meeting.attendeesCount ?? 0,
  created_at: meeting.date,
  last_joined_at: meeting.lastJoinedAt ?? null,
});

export { presentMeeting };
