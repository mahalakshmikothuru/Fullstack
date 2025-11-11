package routes

import (
	"event-backend/controllers"
	"event-backend/db"
	"event-backend/utils"

	"github.com/gin-gonic/gin"
)

func SetupRoutes() *gin.Engine {
	db.Connect()

	router := gin.Default()

	// CORS middleware
	router.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "http://localhost:3000")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, GET, PUT, DELETE, OPTIONS")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(200)
			return
		}
		c.Next()
	})

	// Public routes
	router.POST("/api/signup", controllers.Signup)
	router.POST("/api/signin", controllers.Signin)
	router.GET("/api/all-events", controllers.GetAllEvents)

	// Protected routes
	auth := router.Group("/api", utils.GetJWTMiddleware())
	{
		// controllers.* are expected to be gin.HandlerFunc (func(*gin.Context)).
		// Use them directly (not gin.WrapF) so they receive *gin.Context.
		auth.POST("/events", controllers.CreateEvent)
		auth.PUT("/events/:id", controllers.UpdateEvent)
		auth.DELETE("/events/:id", controllers.DeleteEvent)

		auth.GET("/my-events", controllers.GetMyEvents)
		auth.POST("/register-event", controllers.RegisterEvent)
		auth.GET("/my-registrations", controllers.GetRegisteredEvents)
		auth.GET("/monitor/registrations", controllers.GetMonitorRegistrations)
		auth.GET("/events/:id/attendees", controllers.GetEventAttendees)
		auth.POST("/events/notify/:id", controllers.NotifyUsersHandler)
		auth.GET("/profile", controllers.GetProfile)
	}

	router.Static("/uploads", "./uploads")

	return router
}
