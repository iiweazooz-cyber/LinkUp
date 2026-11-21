# LinkUp: the parts of the GP2 report that the code must follow

Copied word for word from the GP2 report (IS-GP2-F00-ReportTemplate-1stSemester-2026-27.docx, saved 20 Nov 2026):
Section 1.7.4, Section 3.4 (use cases UC1 to UC8, Tables 4 to 11), Section 3.5 (non-functional requirements),
the sequence diagram texts of Section 4.1.3 (with the matching formula) and Section 4.2 (ER diagram text and
data dictionary, Tables 12 to 23). Figures are not included: see the report for Figures 6 to 26.

The report is the source of truth. If this file and the report ever differ, the report wins, and this file
must be updated.

## Section 1.7.4 Boundaries and Limitations

- The project is focused on building a functional prototype to highlight the system's core features.

- The prototype allows each attendee to be registered for up to three events at a time, counting only events that have not ended. Past registrations remain in the personal networking summary, and event organizers can create and publish several events.

## Section 3.4 Functional Requirements (use cases)

This section presents the functional requirements of the LinkUp system using a UML 2.5.1 use case diagram [5]. The diagram shows how the two main actors, Attendee and Event Organizer, interact with the main functions of the system. The diagram reflects the requirements gathered in Section 3.1 and the stakeholder requirements documented in Section 3.2. The Attendee can sign up and log in, manage a professional profile, register for an event, view connection suggestions, send connection requests, respond to connection requests, and view a networking summary. The Event Organizer can sign up and log in and create and publish events. The use case diagram is shown in Figure 6.

**3.4.1 Use Case Descriptions**

Tables 4 to 11 describe the main use cases of the LinkUp system. Each table includes the use case ID, use case name, actors, description, preconditions, main flow, alternative flow, and postconditions.

**Table 4**: Use Case Description for UC1 Sign Up and Log In.

| **Use Case ID** | UC1 |
| --- | --- |
| **Use Case Name** | Sign Up and Log In |
| **Actor(s)** | Attendee, Event Organizer |
| **Description** | Allows a new user to create an account in LinkUp and an existing user to log in to access the system based on their role. |
| **Preconditions** | The user has access to the LinkUp system through a web browser. |
| **Main Flow** | The user opens the LinkUp system. The user chooses either Sign Up or Log In. If the user chooses Sign Up, the user selects a role: Attendee or Event Organizer. The user enters the required account information. If the user chooses Log In, the user enters valid login credentials. The system validates the information entered. The system grants access and directs the user to the correct home page based on their role. |
| **Alternative Flow** | If the entered information is incomplete or the login credentials are invalid, the system displays an error message and asks the user to correct the information or try again. |
| **Postconditions** | The user is logged into the system and able to access features based on their role. |

**Table 5: **Use Case Description for UC2 Manage Professional Profile.

| **Use Case ID** | UC2 |
| --- | --- |
| **Use Case Name** | Manage Professional Profile |
| **Actor(s)** | Attendee |
| **Description** | Allows the attendee to create and update a professional profile that contains skills, interests, contact details, and networking goals used by the system to generate connection suggestions. |
| **Preconditions** | The attendee is logged into the system. |
| **Main Flow** | 1. The attendee opens the profile section. 2. The attendee enters or updates their professional information. 3. The attendee saves the changes. 4. The system stores the updated profile. |
| **Alternative Flow** | If required fields are missing, the system highlights them and prevents saving until they are completed. |
| **Postconditions** | The attendee's professional profile is created or updated and ready to be used by the matching process. |

**Table 6: **Use Case Description for UC3 Create and Publish Event.

| **Use Case ID** | UC3 |
| --- | --- |
| **Use Case Name** | Create and Publish Event |
| **Actor(s)** | Event Organizer |
| **Description** | Allows the organizer to create a new event, set its details such as name, date, time, and capacity, and publish it to make it available for attendee registration. |
| **Preconditions** | The organizer is logged into the system. |
| **Main Flow** | 1. The organizer opens the event management section. 2. The organizer creates a new event. 3. The organizer sets the event details. 4. The organizer publishes the event. 5. The system stores the event and makes it available for registration. |
| **Alternative Flow** | If required event details are missing, the system prevents publishing and asks the organizer to complete them. |
| **Postconditions** | The event is published and visible to attendees for registration. |

**Table 7:** Use Case Description for UC4 Register for Event.

| **Use Case ID** | UC4 |
| --- | --- |
| **Use Case Name** | Register for Event |
| **Actor(s)** | Attendee |
| **Description** | Allows the attendee to register for a published event in order to participate in its networking process. |
| **Preconditions** | The attendee is logged in and has a complete professional profile. A published event is available. The attendee is registered for fewer than three events that have not ended. |
| **Main Flow** | 1. The attendee views the list of published events. 2. The attendee selects the event they want to register for. 3. The attendee confirms the registration. 4. The system records the registration and confirms it to the attendee. |
| **Alternative Flow** | If the event has reached its capacity, the system informs the attendee that registration is not possible. |
| **Postconditions** | The attendee is registered for the event and eligible to receive connection suggestions for that event. |

**Table 8:** Use Case Description for UC5 View Connection Suggestions.

| **Use Case ID** | UC5 |
| --- | --- |
| **Use Case Name** | View Connection Suggestions |
| **Actor(s)** | Attendee |
| **Description** | Allows the attendee to view a ranked list of relevant connection suggestions generated by the system based on profile similarity within a specific event. |
| **Preconditions** | The attendee is registered for an event and has a complete professional profile. |
| **Main Flow** | 1. The attendee opens the suggested connections section for the registered event. 2. The system analyzes the attendee's profile and goals. 3. The system generates a ranked list of relevant connection suggestions. 4. The system displays the list to the attendee. |
| **Alternative Flow** | If no relevant suggestions are available, the system informs the attendee and recommends updating the profile to improve future suggestions. |
| **Postconditions** | The attendee has reviewed a ranked list of suggested connections relevant to the event. |

**Table 9:** Use Case Description for UC6 Send Connection Request.

| **Use Case ID** | UC6 |
| --- | --- |
| **Use Case Name** | Send Connection Request |
| **Actor(s)** | Attendee |
| **Description** | Allows the attendee to send a connection request to a suggested participant in order to initiate a professional connection within the event. |
| **Preconditions** | The attendee has reviewed connection suggestions for participants registered in the same event. |
| **Main Flow** | 1. The attendee selects a suggested participant from the list. 2. The attendee chooses to send a connection request. 3. The system records the request and delivers it to the recipient. 4. The system notifies the sender that the request has been sent successfully. |
| **Alternative Flow** | If the recipient does not respond, the request remains pending and the attendee may continue reviewing other suggestions. |
| **Postconditions** | The connection request is recorded by the system and sent to the recipient. |

**Table 10:** Use Case Description for UC7 Respond to Connection Requests.

| **Use Case ID** | UC7 |
| --- | --- |
| **Use Case Name** | Respond to Connection Requests |
| **Actor(s)** | Attendee |
| **Description** | Allows the attendee to respond to incoming connection requests by accepting or rejecting them. When a request is accepted, the system provides the contact information of both attendees in line with the data privacy requirement. |
| **Preconditions** | The attendee has received at least one connection request from a participant registered in the same event. |
| **Main Flow** | 1. The attendee opens the incoming connection requests section. 2. The attendee selects a request to review. 3. The attendee accepts or rejects the request. 4. If accepted, the system provides the contact information of both attendees to each other. 5. If rejected, the system records the rejection. |
| **Alternative Flow** | If the attendee does not respond, the request remains in pending status until the attendee takes action. |
| **Postconditions** | The connection is either established with shared contact information or closed with a recorded rejection. |

**Table 11:** Use Case Description for UC8 View Networking Summary.

| **Use Case ID** | UC8 |
| --- | --- |
| **Use Case Name** | View Networking Summary |
| **Actor(s)** | Attendee |
| **Description** | Allows the attendee to view a summary of their networking activity, including registered events, sent connection requests, and accepted connections. |
| **Preconditions** | The attendee is logged into the system. |
| **Main Flow** | 1. The attendee opens the networking summary section. 2. The system retrieves the attendee's networking activity. 3. The system displays the summary to the attendee. |
| **Alternative Flow** | If the attendee has no networking activity yet, the system displays a message indicating that the summary is empty. |
| **Postconditions** | The attendee has reviewed their personal networking activity within the system. |

The use case diagram in Figure 6 and the use case descriptions in Tables 4 to 11 are consistent with the requirements gathered in Section 3.1, the stakeholder requirements in Section 3.2, and the proposed business process in Section 3.3. This confirms that the main system functionalities are aligned with the project scope and the requirements reviewed during the analysis phase.

## Section 3.5 Non-functional Requirements

This section presents the non-functional requirements of the LinkUp system. Non-functional requirements describe the quality attributes of the system, such as performance, interaction capability (usability), reliability, security, compatibility, and maintainability [6], as well as sustainability. They are derived from the requirements gathered in Section 3.1 and the stakeholder requirements documented in Section 3.2, and they support the proposed business process described in Section 3.3 and the functional requirements presented in Section 3.4. The non-functional requirements are organized into seven categories: Performance, Security and Privacy, Usability, Reliability, Compatibility, Maintainability, and Sustainability. Together, these requirements serve as a tool to verify that the proposed system meets the requirements reviewed during the analysis phase and aligns with the project scope defined in Section 1.7.

**3.5.1 Performance**

Performance requirements describe how quickly and efficiently the system must respond to user actions during normal use.

**Page Response Time: **The system shall load the main user interface pages, such as the home page, profile page, event list page, and networking summary page, within three seconds under normal usage, which is well below the 10-second limit for keeping the user focused on the task [7].

**Matching Response Time: **The system shall generate and display connection suggestions within five seconds after the attendee opens the connection suggestions of a registered event.

**User Action Confirmation: **The system shall confirm user actions, such as registering for an event or sending a connection request, within two seconds after submission.

**3.5.2 Security and Privacy**

Security requirements describe how the system protects user accounts and personal information, in line with the data privacy requirement defined in Section 3.2.2.

**Authentication: **The system shall require users to log in with a valid email and password before accessing attendee or organizer features.

**Password Protection: **The system shall protect user passwords by storing them as hashed values instead of plain text [8].

**Profile Visibility: **The system shall ensure that user profiles are visible only to participants registered in the same event and not to external parties or participants from other events.

**Contact Information Privacy: **The system shall provide contact information of attendees to each other only after both parties have mutually accepted a connection request.

**3.5.3 Usability**

Usability requirements describe how easy and clear the system is for attendees and event organizers to use.

**Ease of Use: **The system shall provide a simple and consistent interface that allows users to complete main tasks, such as creating a profile or registering for an event, easily.

**Navigation Clarity: **The system shall use clear menus and labels so users can easily find the main functions.

**Error Messages: **The system shall display clear messages when an action fails, explaining the problem and how the user can fix it.

**Language: **The system interface shall use clear English.

**3.5.4 Reliability**

Reliability requirements describe how the system behaves under normal use and how it handles unexpected situations during the prototype testing phase.

**System Availability: **The system shall be accessible during planned testing sessions so attendees and organizers can use its main functions.

**Data Consistency: **The system shall keep user profiles, event information, and connection request states consistent after every successful action.

**Error Handling: **The system shall show a clear error message when the user enters incorrect or incomplete information, such as missing required fields or invalid login details, and allow the user to correct the mistake.

**3.5.5 Compatibility**

Compatibility requirements describe the environments in which the system is expected to operate. Since the system is web-based, as defined in the project scope in Section 1.7, the focus is on browser and device compatibility.

**Browser Compatibility: **The system shall run on common web browsers such as Google Chrome, Microsoft Edge, Safari, and Firefox.

**Display Compatibility: **The system shall display clearly on common desktop and laptop screen sizes.

**Web-Based Access: **Users shall be able to access the system through a web browser without installing a separate application.

**3.5.6 Maintainability**

Maintainability requirements describe how the system is structured to support future updates and improvements after GP2.

**Organized System Structure: **The system shall be organized into clear parts, such as user interface, application logic, and data storage, so future updates can be applied more easily.

**Code Clarity: **The system code shall use clear names and comments to make it easier for the project team to understand and update.

**Editable System Settings: **Important system values, such as matching settings, shall be kept in a clear settings area or configuration file so they can be updated easily.

**3.5.7 Sustainability**

Sustainability requirements describe how the system supports environmental and long-term operational sustainability, in line with green computing principles.

**Reduced Paper Use:** The system shall provide event registration, professional profiles, and networking summaries digitally to reduce the need for printed materials.

**Efficient Data Use:** The system shall avoid unnecessary data loading to reduce system resource usage during normal use.

The non-functional requirements in this section are consistent with the requirements gathered in Section 3.1, the stakeholder requirements in Section 3.2, the proposed business process in Section 3.3, and the functional requirements in Section 3.4. They help confirm that the LinkUp system supports the project scope defined in Section 1.7.

## Section 4.1.3 Sequence Diagrams (text only)

The following sequence diagrams show the interactions between the actors and objects of the LinkUp system for the use cases described in Section 3.4. Each object lifeline corresponds to a problem-domain class defined in Figure 16; therefore, user interface and database elements are not shown. Since UC1 consists of two distinct scenarios, it is represented by two sequence diagrams: one for the Sign Up scenario and one for the Log In scenario.

Figure 17 shows the sequence diagram for the Sign Up scenario of UC1. When the user submits valid and complete account information, an Attendee or an EventOrganizer object is created according to the selected role, and access is granted to the matching home page. If the information is invalid or incomplete, no object is created, an error message is displayed, and the user corrects the information and submits it again.

**Figure 17:** Sequence Diagram for UC1 – Sign Up Scenario.

Figure 18 shows the sequence diagram for the Log In scenario of UC1. The user enters an email and a password; the system finds the account by email, and the account object then checks the password. If the credentials are valid, access is granted to the home page that matches the user's role; otherwise, an error message is displayed and the user enters the credentials again.

**Figure 18**: Sequence Diagram for UC1 – Log In Scenario.

Figure 19 shows the sequence diagram for UC2 – Manage Professional Profile. The attendee submits the profile information to the ProfessionalProfile object, which validates the required fields. If all required fields are complete, the profile is saved; otherwise, the missing fields are highlighted and saving is prevented.

**Figure 19**: Sequence Diagram for UC2 – Manage Professional Profile.

Figure 20 shows the sequence diagram for UC3 – Create and Publish Event. The event organizer submits the event details, and the EventOrganizer object creates a new Event object and requests its publication. The Event object then validates its required details; if they are complete, the event is published; otherwise, publishing is prevented and the missing details are requested.

**Figure 20:** Sequence Diagram for UC3 – Create and Publish Event.

Figure 21 shows the sequence diagram for UC4 – Register for Event. The attendee requests registration for a selected event, and the Attendee object asks the Event object whether capacity is available. If capacity is available, an EventRegistration object is created and confirmed; otherwise, the attendee is informed that registration is not possible because the event is full.

**Figure 21**: Sequence Diagram for UC4 – Register for Event.

Figure 22 shows the sequence diagram for UC5 – View Connection Suggestions, in which the MatchingService compares the professional profile of the requesting attendee with the profiles of other attendees registered in the same event. The comparison considers skills, interests, and networking goals to calculate a similarity score for each pair of attendee profiles. For each of the three categories, the similarity of two attendees' sets A and B is the cosine similarity used in content-based recommender systems, |A ∩ B| / √(|A| × |B|), from 0 when they share nothing to 1 when the sets are identical [9]. The similarityScore is the average of the three values, stored with four decimal places (DECIMAL(7,4) in Table 22) and shown as a percentage; only attendees with a score above 0 are suggested. The suggestions are then ranked by similarity score, so that the most relevant connections are presented first. If no relevant suggestions are found, the attendee is informed, and a profile update is recommended.

**Figure 22:** Sequence Diagram for UC5 – View Connection Suggestions.

Figure 23 shows the sequence diagram for UC6 – Send Connection Request. The attendee selects a suggestion, and the Attendee object creates a ConnectionRequest from it and sends the request, after which the attendee is notified that the request was sent successfully. While the recipient has not responded, the request remains in the PENDING status, and the attendee may continue reviewing other suggestions.

**Figure 23:** Sequence Diagram for UC6 – Send Connection Request.

**Figure 24:** Sequence Diagram for UC7 – Respond to Connection Requests.

Figure 24 shows the sequence diagram for UC7 – Respond to Connection Requests. If the attendee accepts the request, its status changes to ACCEPTED, and after the privacy check confirms that the contact information can be revealed, the contact information of both attendees is provided. If the attendee rejects the request, its status changes to REJECTED and the rejection is recorded; if the attendee does not respond, the request remains in the PENDING status.

Figure 25 shows the sequence diagram for UC8 – View Networking Summary. When the attendee opens the networking summary, the NetworkingSummary object is refreshed with the attendee's latest activity and checked for content. If it is not empty, the registered events, sent requests, and accepted connections are retrieved and displayed; otherwise, the attendee is informed that the networking summary is empty.

**Figure 25:** Sequence Diagram for UC8 – View Networking Summary.

## Section 4.2 Data Modelling

**4.2.1 ER Diagram**

Figure 26 shows the entity relationship diagram (ERD) of the LinkUp relational database, based on the persistent data in the class diagram in Figure 16 and normalized to the third normal form (3NF). It shows each table's attributes, data types, primary and foreign keys, relationship names, and cardinalities.

**Figure 26**: Entity Relationship Diagram of the LinkUp System.

The skills, interests, and networking goals modeled as lists in Figure 16 are stored in separate tables and linked to profiles through junction tables, so each attribute holds a single value (1NF). The junction tables contain only their composite keys and the other tables use single-attribute keys, so no partial dependencies exist (2NF). No non-key attribute depends on another non-key attribute (3NF).

Certain values are derived from stored records and are not stored: the networking summary is calculated from EventRegistration and ConnectionRequest records, the sender and recipient of a request are obtained through its ConnectionSuggestion, and the rank of a suggestion is determined by ordering suggestions by similarityScore. The similarityScore itself is stored because it is the result produced by the matching component.

Attendee and EventOrganizer are represented by one Users table with a role attribute, since neither subclass has attributes of its own. ConnectionRequestStatus is mapped to the constrained status attribute in ConnectionRequest, and MatchingService has no database table because it represents application logic.

**4.2.2 Data Dictionary**

Tables 12 to 23 present the data dictionary of the LinkUp database, with one data dictionary table for each database table shown in the entity relationship diagram in Figure 26. For each attribute, the tables list its data type, key, constraints, and description, using the same names as the diagram. Foreign key references and constraints that involve more than one attribute are listed below each table.

**Table 12**: Data Dictionary of the Users Table.

| **Attribute** | **Data Type** | **Key** | **Constraints** | **Description** |
| --- | --- | --- | --- | --- |
| userId | INT | PK | NOT NULL | Unique identifier of the user account. |
| firstName | VARCHAR(50) |  | NOT NULL | First name of the user. |
| lastName | VARCHAR(50) |  | NOT NULL | Last name of the user. |
| email | VARCHAR(100) |  | NOT NULL, UNIQUE | Email address used to log in. |
| passwordHash | VARCHAR(255) |  | NOT NULL | Hashed value of the user's password; plain-text passwords are not stored. |
| role | VARCHAR(20) |  | NOT NULL, CHECK (role IN ('ATTENDEE', 'EVENT_ORGANIZER')) | Role that determines whether the user is an attendee or an event organizer. |

**Table 13:** Data Dictionary of the ProfessionalProfile Table.

| **Attribute** | **Data Type** | **Key** | **Constraints** | **Description** |
| --- | --- | --- | --- | --- |
| profileId | INT | PK | NOT NULL | Unique identifier of the professional profile. |
| userId | INT | FK | NOT NULL, UNIQUE | Attendee who owns the profile; UNIQUE allows only one profile per attendee. |
| contactInformation | VARCHAR(255) |  | NOT NULL | Contact details of the attendee, provided only after a connection request is accepted. |

**Foreign key: **userId references Users (userId).

**Table 14:** Data Dictionary of the Skill Table.

| **Attribute** | **Data Type** | **Key** | **Constraints** | **Description** |
| --- | --- | --- | --- | --- |
| skillId | INT | PK | NOT NULL | Unique identifier of the skill. |
| skillName | VARCHAR(100) |  | NOT NULL, UNIQUE | Name of a skill that can be added to a profile. |

**Table 15:** Data Dictionary of the Interest Table.

| **Attribute** | **Data Type** | **Key** | **Constraints** | **Description** |
| --- | --- | --- | --- | --- |
| interestId | INT | PK | NOT NULL | Unique identifier of the interest. |
| interestName | VARCHAR(100) |  | NOT NULL, UNIQUE | Name of a professional interest that can be added to a profile. |

**Table 16:** Data Dictionary of the NetworkingGoal Table.

| **Attribute** | **Data Type** | **Key** | **Constraints** | **Description** |
| --- | --- | --- | --- | --- |
| goalId | INT | PK | NOT NULL | Unique identifier of the networking goal. |
| goalName | VARCHAR(100) |  | NOT NULL, UNIQUE | Name of a networking goal that can be added to a profile. |

**Table 17:** Data Dictionary of the ProfileSkill Table.

| **Attribute** | **Data Type** | **Key** | **Constraints** | **Description** |
| --- | --- | --- | --- | --- |
| profileId | INT | PK, FK | NOT NULL | Profile that has the skill. |
| skillId | INT | PK, FK | NOT NULL | Skill assigned to the profile; the composite key prevents duplicate skills. |

**Primary key: **(profileId, skillId).

**Foreign keys: **profileId references ProfessionalProfile (profileId); skillId references Skill (skillId).

**Table 18:** Data Dictionary of the ProfileInterest Table.

| **Attribute** | **Data Type** | **Key** | **Constraints** | **Description** |
| --- | --- | --- | --- | --- |
| profileId | INT | PK, FK | NOT NULL | Profile that has the interest. |
| interestId | INT | PK, FK | NOT NULL | Interest assigned to the profile; the composite key prevents duplicate interests. |

**Primary key: **(profileId, interestId).

**Foreign keys: **profileId references ProfessionalProfile (profileId); interestId references Interest (interestId).

**Table 19:** Data Dictionary of the ProfileGoal Table.

| **Attribute** | **Data Type** | **Key** | **Constraints** | **Description** |
| --- | --- | --- | --- | --- |
| profileId | INT | PK, FK | NOT NULL | Profile that has the networking goal. |
| goalId | INT | PK, FK | NOT NULL | Networking goal assigned to the profile; the composite key prevents duplicate goals. |

**Primary key: **(profileId, goalId).

**Foreign keys: **profileId references ProfessionalProfile (profileId); goalId references NetworkingGoal (goalId).

**Table 20:** Data Dictionary of the Event Table.

| **Attribute** | **Data Type** | **Key** | **Constraints** | **Description** |
| --- | --- | --- | --- | --- |
| eventId | INT | PK | NOT NULL | Unique identifier of the event. |
| organizerId | INT | FK | NOT NULL | Event organizer who created the event. |
| name | VARCHAR(100) |  | NOT NULL | Name of the event. |
| category | VARCHAR(50) |  | NOT NULL | Category of the event. |
| eventDate | DATE |  | NOT NULL | Date on which the event takes place. |
| startTime | TIME |  | NOT NULL | Start time of the event. |
| endTime | TIME |  | NOT NULL | End time of the event. |
| location | VARCHAR(150) |  | NOT NULL | Location of the event. |
| capacity | INT |  | NOT NULL, CHECK (capacity > 0) | Maximum number of attendees who can register for the event. |
| published | BOOLEAN |  | NOT NULL | Indicates whether the event has been published and is available for registration. |

**Foreign key: **organizerId references Users (userId).

**Table constraint: **CHECK (endTime > startTime).

**Table 21:** Data Dictionary of the EventRegistration Table.

| **Attribute** | **Data Type** | **Key** | **Constraints** | **Description** |
| --- | --- | --- | --- | --- |
| registrationId | INT | PK | NOT NULL | Unique identifier of the registration. |
| attendeeId | INT | FK | NOT NULL | Attendee who registered for the event. |
| eventId | INT | FK | NOT NULL | Event for which the attendee registered; the unique pair prevents duplicate registrations. |
| confirmed | BOOLEAN |  | NOT NULL | Indicates whether the registration has been confirmed. |

**Foreign keys: **attendeeId references Users (userId); eventId references Event (eventId).

**Table constraint: **UNIQUE (attendeeId, eventId).

**Table 22:** Data Dictionary of the ConnectionSuggestion Table.

| **Attribute** | **Data Type** | **Key** | **Constraints** | **Description** |
| --- | --- | --- | --- | --- |
| suggestionId | INT | PK | NOT NULL | Unique identifier of the connection suggestion. |
| attendeeId | INT | FK | NOT NULL | Attendee who receives the suggestion. |
| suggestedAttendeeId | INT | FK | NOT NULL | Attendee who is suggested as a connection. |
| eventId | INT | FK | NOT NULL | Event within which the suggestion is generated. |
| similarityScore | DECIMAL(7,4) |  | NOT NULL | Similarity score produced by the matching component; suggestions are ranked by this score, highest first. |

**Foreign keys: **attendeeId and suggestedAttendeeId reference Users (userId); eventId references Event (eventId).

**Table constraints: **UNIQUE (attendeeId, suggestedAttendeeId, eventId); CHECK (suggestedAttendeeId <> attendeeId).

**Table 23:** Data Dictionary of the ConnectionRequest Table.

| **Attribute** | **Data Type** | **Key** | **Constraints** | **Description** |
| --- | --- | --- | --- | --- |
| requestId | INT | PK | NOT NULL | Unique identifier of the connection request. |
| suggestionId | INT | FK | NOT NULL, UNIQUE | Suggestion from which the request was created; its attendee is the sender and its suggested attendee is the recipient. |
| status | VARCHAR(10) |  | NOT NULL, DEFAULT 'PENDING', CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED')) | Current state of the connection request. |

**Foreign key: **suggestionId references ConnectionSuggestion (suggestionId).
