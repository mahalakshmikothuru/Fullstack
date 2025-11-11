package main

import (
	"event-backend/routes"
)

func main() {
	// routes.SetupRoutes returns a configured *gin.Engine
	r := routes.SetupRoutes()
	r.Run(":8080")
}
