package controllers

import (
	"event-backend/db"
	"event-backend/models"
	"strconv"

	"github.com/gin-gonic/gin"
)

func GetProfile(c *gin.Context) {
	userIDStr := c.GetHeader("user_id")
	userID, err := strconv.Atoi(userIDStr)
	if err != nil {
		c.JSON(500, gin.H{"error": "Failed to retrieve user profile"})
		return
	}
	row, err := db.DB.Query(`SELECT id, name, email, role FROM users WHERE id=$1`, userID)
	if err != nil {
		c.JSON(500, gin.H{"error": "Failed to retrieve user profile"})
		return
	}
	defer row.Close()
	var profile models.User
	if row.Next() {
		err := row.Scan(&profile.ID, &profile.Name, &profile.Email, &profile.Role)
		if err != nil {
			c.JSON(500, gin.H{"error": "Failed to parse user profile"})
			return
		}
	}

	c.JSON(200, profile)
}
