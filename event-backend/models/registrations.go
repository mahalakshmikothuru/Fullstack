package models

import (
	"event-backend/db"
)

type Registration struct {
	ID       uint   `json:"id" gorm:"primaryKey;autoIncrement"`
	UserID   uint   `json:"user_id"`
	EventID  uint   `json:"event_id"`
	UserName string `json:"user_name"`
}

func GetEventsForUser(userID int) ([]Event, error) {
	rows, err := db.DB.Query(`
		SELECT e.id, e.title, e.description, e.date_time, e.location, e.category, e.poster_url, e.organizer_id, e.created_at
		FROM events e
		INNER JOIN registrations r ON r.event_id = e.id
		WHERE r.user_id = $1
		ORDER BY e.date_time DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []Event
	for rows.Next() {
		var e Event
		if err := rows.Scan(&e.ID, &e.Title, &e.Description, &e.DateTime, &e.Location, &e.Category, &e.PosterURL, &e.OrganizerID, &e.CreatedAt); err != nil {
			return nil, err
		}
		events = append(events, e)
	}
	return events, nil
}

type RegistrationOverview struct {
	EventID           int    `json:"event_id"`
	Title             string `json:"title"`
	PosterURL         string `json:"poster_url"`
	RegistrationCount int    `json:"registration_count"`
	LastRegistration  string `json:"last_registration_at"`
}

func GetRegistrationCountsByOrganizer(organizerID int) ([]RegistrationOverview, error) {

	rows, err := db.DB.Query(`
		SELECT e.id, e.title, e.poster_url, COUNT(r.id) AS registration_count, '' AS last_registration_at
		FROM events e
		LEFT JOIN registrations r ON r.event_id = e.id
		WHERE e.organizer_id = $1
		GROUP BY e.id, e.title, e.poster_url
		ORDER BY registration_count DESC, e.date_time DESC
	`, organizerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []RegistrationOverview
	for rows.Next() {
		var r RegistrationOverview
		if err := rows.Scan(&r.EventID, &r.Title, &r.PosterURL, &r.RegistrationCount, &r.LastRegistration); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, nil
}

type Attendee struct {
	UserID    int    `json:"user_id"`
	UserName  string `json:"user_name"`
	UserEmail string `json:"user_email"`
	CreatedAt string `json:"created_at"`
}

func GetAttendeesByEvent(eventID int, limit int) ([]Attendee, error) {

	rows, err := db.DB.Query(`
		SELECT u.id, u.name, u.email, ''::text
		FROM registrations r
		LEFT JOIN users u ON r.user_id = u.id
		WHERE r.event_id = $1
		ORDER BY r.id DESC
		LIMIT $2
	`, eventID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []Attendee
	for rows.Next() {
		var a Attendee
		if err := rows.Scan(&a.UserID, &a.UserName, &a.UserEmail, &a.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, a)
	}
	return out, nil
}
