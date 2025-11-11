package controllers

import (
	"event-backend/db"
	"fmt"
	"net/http"
	"github.com/gin-gonic/gin"
	"gopkg.in/gomail.v2"
)

func NotifyUsersHandler(c *gin.Context) {
	eventID := c.Param("id")

	rows, err := db.DB.Query(`
		SELECT u.email
		FROM registrations r
		JOIN users u ON r.user_id = u.id
		WHERE r.event_id = $1
	`, eventID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch registrations"})
		return
	}
	defer rows.Close()

	var emails []string
	for rows.Next() {
		var email string
		if err := rows.Scan(&email); err == nil {
			emails = append(emails, email)
		}
	}

	if len(emails) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "No registered users found"})
		return
	}

	for _, email := range emails {
		if err := sendMail(email, "Event Notification", "Hello! Request to attend the event"); err != nil {
			fmt.Println("Failed to send to:", email, err)
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"message": fmt.Sprintf("Notifications sent to %d users", len(emails)),
	})
}

func sendMail(to, subject, body string) error {
	m := gomail.NewMessage()
	m.SetHeader("From", "kothurumahalakshmi23@gmail.com")
	m.SetHeader("To", to)
	m.SetHeader("Subject", subject)
	m.SetBody("text/plain", body)

	d := gomail.NewDialer("smtp.gmail.com", 587, "kothurumahalakshmi23@gmail.com", "sptdpnhrrfsuhtim")
	return d.DialAndSend(m)
}
