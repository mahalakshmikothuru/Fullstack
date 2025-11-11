package controllers

import (
	"event-backend/db"
	"event-backend/models"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
)

type EventWithCount struct {
	ID            int    `json:"id"`
	Title         string `json:"title"`
	Description   string `json:"description"`
	DateTime      string `json:"date_time"`
	Location      string `json:"location"`
	Category      string `json:"category"`
	PosterURL     string `json:"poster_url"`
	Registrations int    `json:"registrations"`
}

func GetMyEvents(c *gin.Context) {
	organizerIDStr := c.GetHeader("user_id")
	organizerID, _ := strconv.Atoi(organizerIDStr)

	rows, err := db.DB.Query(`
		SELECT e.id, e.title, e.description, e.date_time, e.location, e.category, e.poster_url,
		       COUNT(r.id) AS registrations
		FROM events e
		LEFT JOIN registrations r ON e.id = r.event_id
		WHERE e.organizer_id=$1
		GROUP BY e.id, e.title, e.description, e.date_time, e.location, e.category, e.poster_url
	`, organizerID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Error fetching events: " + err.Error()})
		return
	}
	defer rows.Close()

	var events []EventWithCount
	for rows.Next() {
		var e EventWithCount
		if err := rows.Scan(&e.ID, &e.Title, &e.Description, &e.DateTime, &e.Location, &e.Category, &e.PosterURL, &e.Registrations); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Error scanning row: " + err.Error()})
			return
		}
		events = append(events, e)
	}

	c.JSON(http.StatusOK, events)
}

func CreateEvent(c *gin.Context) {
	
	organizerID := 0
	if uid, exists := c.Get("user_id"); exists {
		switch v := uid.(type) {
		case int:
			organizerID = v
		case float64:
			organizerID = int(v)
		case string:
			organizerID, _ = strconv.Atoi(v)
		}
	} else {
		organizerIDStr := c.GetHeader("user_id")
		organizerID, _ = strconv.Atoi(organizerIDStr)
	}

	if organizerID == 0 {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or missing organizer (authenticate first)"})
		return
	}

	title := c.PostForm("title")
	description := c.PostForm("description")
	dateTimeStr := c.PostForm("date_time")
	location := c.PostForm("location")
	category := c.PostForm("category")

	dateTime, _ := time.Parse(time.RFC3339, dateTimeStr)

	file, err := c.FormFile("poster")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Error reading file: " + err.Error()})
		return
	}

	uploadDir := "./uploads"
	os.MkdirAll(uploadDir, os.ModePerm)
	filePath := filepath.Join(uploadDir, file.Filename)
	dst, err := os.Create(filePath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Error saving file"})
		return
	}
	defer dst.Close()

	src, _ := file.Open()
	defer src.Close()
	io.Copy(dst, src)

	posterURL := fmt.Sprintf("http://localhost:8080/uploads/%s", file.Filename)

	event := models.Event{
		Title:       title,
		Description: description,
		DateTime:    dateTime,
		Location:    location,
		Category:    category,
		PosterURL:   posterURL,
		OrganizerID: organizerID,
	}

	if err := event.Create(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Error creating event: " + err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Event created successfully"})
}

func GetAllEvents(c *gin.Context) {
	events, err := models.GetAllEvents()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Error fetching events: " + err.Error()})
		return
	}
	c.JSON(http.StatusOK, events)
}

func UpdateEvent(c *gin.Context) {
	idStr := c.Param("id")
	eventID, err := strconv.Atoi(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid event ID"})
		return
	}

	organizerIDStr := c.GetHeader("user_id")
	organizerID, _ := strconv.Atoi(organizerIDStr)

	title := c.PostForm("title")
	description := c.PostForm("description")
	dateTimeStr := c.PostForm("date")
	location := c.PostForm("location")
	category := c.PostForm("category")

	var dateTime time.Time
	if dateTimeStr != "" {
		dateTime, _ = time.Parse(time.RFC3339, dateTimeStr)
	}

	var posterURL string
	file, err := c.FormFile("poster")
	if err == nil {
		uploadDir := "./uploads"
		os.MkdirAll(uploadDir, os.ModePerm)
		filePath := filepath.Join(uploadDir, file.Filename)
		dst, err := os.Create(filePath)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Error saving file"})
			return
		}
		defer dst.Close()
		src, _ := file.Open()
		defer src.Close()
		io.Copy(dst, src)
		posterURL = fmt.Sprintf("http://localhost:8080/uploads/%s", file.Filename)
	}

	event := models.Event{
		ID:          eventID,
		Title:       title,
		Description: description,
		DateTime:    dateTime,
		Location:    location,
		Category:    category,
		PosterURL:   posterURL,
		OrganizerID: organizerID,
	}

	if err := event.Update(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Error updating event: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Event updated successfully"})
}

func DeleteEvent(c *gin.Context) {
	idStr := c.Param("id")
	eventID, err := strconv.Atoi(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid event ID"})
		return
	}

	organizerIDStr := c.GetHeader("user_id")
	organizerID, _ := strconv.Atoi(organizerIDStr)

	if err := models.DeleteEvent(eventID, organizerID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Error deleting event: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Event deleted successfully"})
}
