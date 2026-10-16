// Who is logged in. In the prototype this is fixed: Faisal Alotaibi (attendee) and
// Nasser Alfaraj (organizer). When Log In (UC1) is built, it comes from the login session
// instead. Pages read the logged-in user only from here, never from the sample data.

export { CURRENT_ATTENDEE_ID, CURRENT_ORGANIZER_ID } from "@/mocks/data";
