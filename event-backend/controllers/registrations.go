package controllers

import (
	"database/sql"
	"event-backend/db"
	"event-backend/models"
	"fmt"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

func RegisterEvent(c *gin.Context) {
	var req struct {
		EventID int `json:"event_id"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	userIDStr := c.GetHeader("user_id")
	userID, _ := strconv.Atoi(userIDStr)

	var exists int
	err := db.DB.QueryRow(
		"SELECT 1 FROM registrations WHERE user_id=$1 AND event_id=$2",
		userID, req.EventID,
	).Scan(&exists)

	if err != sql.ErrNoRows && err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "DB error"})
		return
	}
	if exists == 1 {
		c.JSON(http.StatusConflict, gin.H{"error": "Already registered"})
		return
	}

	_, err = db.DB.Exec(
		"INSERT INTO registrations (user_id, event_id) VALUES ($1, $2)",
		userID, req.EventID,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to register"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Registration successful"})
}

func GetRegisteredEvents(c *gin.Context) {
	userIDStr := c.GetHeader("user_id")
	userID, err := strconv.Atoi(userIDStr)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid user"})
		return
	}

	events, err := models.GetEventsForUser(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, events)
}

func GetMonitorRegistrations(c *gin.Context) {
	userIDStr := c.GetHeader("user_id")
	userID, err := strconv.Atoi(userIDStr)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid user"})
		return
	}

	rows, err := models.GetRegistrationCountsByOrganizer(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, rows)
}

func GetEventAttendees(c *gin.Context) {
	idStr := c.Param("id")
	eventID, err := strconv.Atoi(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid event id"})
		return
	}

	format := c.Query("format")
	limit := 500
	attendees, err := models.GetAttendeesByEvent(eventID, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if format == "csv" {
		c.Header("Content-Type", "text/csv")
		c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=attendees_%d.csv", eventID))
		c.String(http.StatusOK, "Name,Email,RegisteredAt\n")
		for _, a := range attendees {
			line := fmt.Sprintf("%s,%s,%s\n", a.UserName, a.UserEmail, a.CreatedAt)
			c.String(http.StatusOK, line)
		}
		return
	}

	c.JSON(http.StatusOK, attendees)
}
