package models

import (
	"event-backend/db"
	"time"
)

type Event struct {
	ID            int       `json:"id"`
	Title         string    `json:"title"`
	Description   string    `json:"description"`
	DateTime      time.Time `json:"date_time"`
	Location      string    `json:"location"`
	Category      string    `json:"category"`
	PosterURL     string    `json:"poster_url"`
	OrganizerID   int       `json:"organizer_id"`
	CreatedAt     time.Time `json:"created_at"`
	Registrations int       `json:"registrations"`
}

func (e *Event) Create() error {
	_, err := db.DB.Exec(
		"INSERT INTO events (title, description, date_time, location, category, poster_url, organizer_id) VALUES ($1,$2,$3,$4,$5,$6,$7)",
		e.Title, e.Description, e.DateTime, e.Location, e.Category, e.PosterURL, e.OrganizerID,
	)
	return err
}

func GetEventsByOrganizer(organizerID int) ([]Event, error) {
	rows, err := db.DB.Query(`
		SELECT e.id, e.title, e.description, e.date_time, e.location, e.category, e.poster_url,
		       COUNT(r.id) AS registrations
		FROM events e
		LEFT JOIN registrations r ON e.id = r.event_id
		WHERE e.organizer_id=$1
		GROUP BY e.id
		ORDER BY e.date_time DESC
	`, organizerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	events := []Event{}
	for rows.Next() {
		var e Event
		err := rows.Scan(&e.ID, &e.Title, &e.Description, &e.DateTime, &e.Location, &e.Category, &e.PosterURL, &e.Registrations)
		if err != nil {
			return nil, err
		}
		events = append(events, e)
	}
	return events, nil
}
func GetAllEvents() ([]Event, error) {
	rows, err := db.DB.Query("SELECT id, title, description, date_time, location, category, poster_url, organizer_id, created_at FROM events ORDER BY created_at DESC")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []Event
	for rows.Next() {
		var e Event
		err := rows.Scan(&e.ID, &e.Title, &e.Description, &e.DateTime, &e.Location, &e.Category, &e.PosterURL, &e.OrganizerID, &e.CreatedAt)
		if err != nil {
			return nil, err
		}
		events = append(events, e)
	}
	return events, nil
}

func (e *Event) Update() error {
	query := `
		UPDATE events
		SET title=$1, description=$2, date_time=$3, location=$4, category=$5,
		    poster_url=CASE WHEN $6 <> '' THEN $6 ELSE poster_url END
		WHERE id=$7 AND organizer_id=$8
	`
	_, err := db.DB.Exec(query, e.Title, e.Description, e.DateTime, e.Location, e.Category, e.PosterURL, e.ID, e.OrganizerID)
	return err
}

func DeleteEvent(id int, organizerID int) error {
	query := `DELETE FROM events WHERE id=$1 AND organizer_id=$2`
	_, err := db.DB.Exec(query, id, organizerID)
	return err
}

func GetRegistrationCountByEvent(eventID int) (int, error) {
	var count int
	row := db.DB.QueryRow("SELECT COUNT(*) FROM registrations WHERE event_id = $1", eventID)
	if err := row.Scan(&count); err != nil {
		return 0, err
	}
	return count, nil
}
