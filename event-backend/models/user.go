package models

import (
	"event-backend/db"
)

type User struct {
	ID       int
	Name     string
	Email    string
	Password string
	Role     string
}

func (u *User) Create() error {
	_, err := db.DB.Exec("INSERT INTO users (name,email,password,role) VALUES ($1,$2,$3,$4)",
		u.Name, u.Email, u.Password, u.Role)
	return err
}

func GetUserByEmail(email string) (*User, error) {
	user := &User{}
	err := db.DB.QueryRow("SELECT id,name,email,password,role FROM users WHERE email=$1", email).
		Scan(&user.ID, &user.Name, &user.Email, &user.Password, &user.Role)
	if err != nil {
		return nil, err
	}
	return user, nil
}
