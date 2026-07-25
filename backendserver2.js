require("dotenv").config();

const express = require("express");
const cors = require("cors");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const passport = require("passport");
const GoogleStrategy =
    require("passport-google-oauth20").Strategy;

const GitHubStrategy =
    require("passport-github2").Strategy;

const pool = require("./database");

const app = express();

app.use(
    cors({
        origin: "http://localhost:5173",
        credentials: true
    })
);

app.use(express.json());

app.use(
    session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            maxAge: 24 * 60 * 60 * 1000
        }
    })
);

app.use(passport.initialize());
app.use(passport.session());


// ==========================
// EMAIL CONFIGURATION
// ==========================

const transporter = nodemailer.createTransport({
    service: "gmail",

    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});


// ==========================
// HELPER: FIND OR CREATE USER
// ==========================

async function findOrCreateOAuthUser(
    provider,
    providerId,
    email,
    name
) {

    // Check OAuth account
    const [oauthUsers] = await pool.query(
        `SELECT user_id
         FROM oauth_accounts
         WHERE provider = ? AND provider_id = ?`,
        [provider, providerId]
    );

    if (oauthUsers.length > 0) {

        const [users] = await pool.query(
            "SELECT * FROM users WHERE id = ?",
            [oauthUsers[0].user_id]
        );

        return users[0];
    }


    // D-01:
    // Check if email already exists

    const [existingUsers] = await pool.query(
        "SELECT * FROM users WHERE email = ?",
        [email]
    );


    let user;


    if (existingUsers.length > 0) {

        user = existingUsers[0];

        // OAuth email is already verified

        await pool.query(
            `UPDATE users
             SET email_verified = TRUE
             WHERE id = ?`,
            [user.id]
        );

    } else {

        // Create new user

        const [result] = await pool.query(
            `INSERT INTO users
             (name, email, email_verified)
             VALUES (?, ?, TRUE)`,
            [name, email]
        );

        const [newUsers] = await pool.query(
            "SELECT * FROM users WHERE id = ?",
            [result.insertId]
        );

        user = newUsers[0];
    }


    // Connect OAuth account

    await pool.query(
        `INSERT INTO oauth_accounts
         (user_id, provider, provider_id)
         VALUES (?, ?, ?)`,
        [
            user.id,
            provider,
            providerId
        ]
    );


    return user;
}


// ==========================
// PASSPORT SESSION
// ==========================

passport.serializeUser(
    (user, done) => {
        done(null, user.id);
    }
);

passport.deserializeUser(
    async (id, done) => {

        try {

            const [users] =
                await pool.query(
                    "SELECT * FROM users WHERE id = ?",
                    [id]
                );

            done(null, users[0]);

        } catch (error) {

            done(error, null);
        }
    }
);


// ==========================
// GOOGLE LOGIN
// ==========================

passport.use(
    new GoogleStrategy(
        {
            clientID:
                process.env.GOOGLE_CLIENT_ID,

            clientSecret:
                process.env.GOOGLE_CLIENT_SECRET,

            callbackURL:
                "http://localhost:5000/auth/google/callback"
        },

        async (
            accessToken,
            refreshToken,
            profile,
            done
        ) => {

            try {

                const email =
                    profile.emails?.[0]?.value;

                const user =
                    await findOrCreateOAuthUser(
                        "google",
                        profile.id,
                        email,
                        profile.displayName
                    );

                done(null, user);

            } catch (error) {

                done(error, null);
            }
        }
    )
);


// ==========================
// GITHUB LOGIN
// ==========================

passport.use(
    new GitHubStrategy(
        {
            clientID:
                process.env.GITHUB_CLIENT_ID,

            clientSecret:
                process.env.GITHUB_CLIENT_SECRET,

            callbackURL:
                "http://localhost:5000/auth/github/callback"
        },

        async (
            accessToken,
            refreshToken,
            profile,
            done
        ) => {

            try {

                let email =
                    profile.emails?.[0]?.value;

                // GitHub may hide email
                // if no public email exists

                if (!email) {

                    return done(
                        new Error(
                            "GitHub account does not have an accessible email."
                        ),
                        null
                    );
                }

                const user =
                    await findOrCreateOAuthUser(
                        "github",
                        profile.id,
                        email,
                        profile.displayName ||
                        profile.username
                    );

                done(null, user);

            } catch (error) {

                done(error, null);
            }
        }
    )
);


// ==========================
// EMAIL SIGNUP
// ==========================

app.post(
    "/api/signup",
    async (req, res) => {

        try {

            const {
                name,
                email,
                password
            } = req.body;


            if (
                !name ||
                !email ||
                !password
            ) {

                return res.status(400).json({
                    message:
                        "All fields are required."
                });
            }


            const [
                existingUsers
            ] = await pool.query(
                "SELECT * FROM users WHERE email = ?",
                [email]
            );


            if (
                existingUsers.length > 0
            ) {

                return res.status(400).json({
                    message:
                        "Email already exists."
                });
            }


            const hashedPassword =
                await bcrypt.hash(
                    password,
                    10
                );


            const [
                result
            ] = await pool.query(
                `INSERT INTO users
                 (name, email, password)
                 VALUES (?, ?, ?)`,
                [
                    name,
                    email,
                    hashedPassword
                ]
            );


            // Create verification token

            const token =
                crypto
                    .randomBytes(32)
                    .toString("hex");


            const expires =
                new Date(
                    Date.now()
                    +
                    24 *
                    60 *
                    60 *
                    1000
                );


            await pool.query(
                `INSERT INTO
                 email_verifications
                 (user_id, token, expires_at)
                 VALUES (?, ?, ?)`,
                [
                    result.insertId,
                    token,
                    expires
                ]
            );


            const verificationLink =
                `http://localhost:5173/verify-email?token=${token}`;


            await transporter.sendMail({

                from:
                    process.env.EMAIL_USER,

                to:
                    email,

                subject:
                    "Confirm your Mini LMS email",

                html: `
                    <h2>Welcome to Mini LMS</h2>

                    <p>
                    Please confirm your email.
                    </p>

                    <a href="${verificationLink}">
                    Confirm Email
                    </a>

                    <p>
                    This link expires in 24 hours.
                    </p>
                `
            });


            res.json({

                message:
                    "Account created. Check your email to confirm your account."

            });


        } catch (error) {

            console.error(error);

            res.status(500).json({

                message:
                    "Signup failed."

            });
        }
    }
);


// ==========================
// EMAIL LOGIN
// ==========================

app.post(
    "/api/login",
    async (req, res) => {

        try {

            const {
                email,
                password
            } = req.body;


            const [
                users
            ] = await pool.query(
                "SELECT * FROM users WHERE email = ?",
                [email]
            );


            // Same message for
            // wrong password or
            // unknown email

            if (
                users.length === 0
            ) {

                return res.status(401).json({

                    message:
                        "Invalid email or password."

                });
            }


            const user =
                users[0];


            if (!user.password) {

                return res.status(401).json({

                    message:
                        "Please login using Google or GitHub."

                });
            }


            const valid =
                await bcrypt.compare(
                    password,
                    user.password
                );


            if (!valid) {

                return res.status(401).json({

                    message:
                        "Invalid email or password."

                });
            }


            req.login(
                user,
                (error) => {

                    if (error) {

                        return res
                            .status(500)
                            .json({

                                message:
                                    "Login failed."

                            });
                    }


                    res.json({

                        message:
                            "Login successful.",

                        user: {
                            id:
                                user.id,

                            name:
                                user.name,

                            email:
                                user.email,

                            role:
                                user.role,

                            email_verified:
                                Boolean(
                                    user.email_verified
                                )
                        }

                    });
                }
            );


        } catch (error) {

            console.error(error);

            res.status(500).json({

                message:
                    "Login failed."

            });
        }
    }
);


// ==========================
// VERIFY EMAIL
// ==========================

app.get(
    "/api/verify-email",
    async (req, res) => {

        try {

            const {
                token
            } = req.query;


            const [
                rows
            ] = await pool.query(

                `SELECT *
                 FROM email_verifications
                 WHERE token = ?
                 AND used = FALSE`,

                [token]
            );


            if (
                rows.length === 0
            ) {

                return res.status(400).json({

                    message:
                        "This verification link is already confirmed or invalid."

                });
            }


            const verification =
                rows[0];


            if (
                new Date(
                    verification.expires_at
                )
                <
                new Date()
            ) {

                return res.status(400).json({

                    message:
                        "This link has expired. Please request a new one."

                });
            }


            await pool.query(

                `UPDATE users
                 SET email_verified = TRUE
                 WHERE id = ?`,

                [
                    verification.user_id
                ]
            );


            await pool.query(

                `UPDATE email_verifications
                 SET used = TRUE
                 WHERE id = ?`,

                [
                    verification.id
                ]
            );


            res.json({

                message:
                    "Email confirmed successfully."

            });


        } catch (error) {

            console.error(error);

            res.status(500).json({

                message:
                    "Verification failed."

            });
        }
    }
);


// ==========================
// START COURSE
// ==========================

app.post(
    "/api/start-course",
    (req, res) => {

        if (!req.isAuthenticated()) {

            return res.status(401).json({

                message:
                    "Please login first."

            });
        }


        if (
            !req.user.email_verified
        ) {

            return res.status(403).json({

                message:
                    "Please confirm your email before starting a course."

            });
        }


        res.json({

            message:
                "Course started successfully."

        });
    }
);


// ==========================
// GOOGLE ROUTES
// ==========================

app.get(
    "/auth/google",

    passport.authenticate(
        "google",
        {
            scope: [
                "profile",
                "email"
            ]
        }
    )
);


app.get(
    "/auth/google/callback",

    passport.authenticate(
        "google",
        {
            failureRedirect:
                "http://localhost:5173/"
        }
    ),

    (req, res) => {

        res.redirect(
            "http://localhost:5173/"
        );
    }
);


// ==========================
// GITHUB ROUTES
// ==========================

app.get(
    "/auth/github",

    passport.authenticate(
        "github",
        {
            scope: [
                "user:email"
            ]
        }
    )
);


app.get(
    "/auth/github/callback",

    passport.authenticate(
        "github",
        {
            failureRedirect:
                "http://localhost:5173/"
        }
    ),

    (req, res) => {

        res.redirect(
            "http://localhost:5173/"
        );
    }
);


// ==========================
// CURRENT USER
// ==========================

app.get(
    "/api/me",
    (req, res) => {

        if (
            !req.isAuthenticated()
        ) {

            return res.status(401).json({

                message:
                    "Not logged in."

            });
        }


        res.json({

            user: {
                id:
                    req.user.id,

                name:
                    req.user.name,

                email:
                    req.user.email,

                role:
                    req.user.role,

                email_verified:
                    Boolean(
                        req.user.email_verified
                    )
            }

        });
    }
);


// ==========================
// LOGOUT
// ==========================

app.post(
    "/api/logout",
    (req, res) => {

        req.logout(
            (error) => {

                if (error) {

                    return res.status(500)
                        .json({

                            message:
                                "Logout failed."

                        });
                }


                req.session.destroy(
                    () => {

                        res.json({

                            message:
                                "Logged out."

                        });

                    }
                );
            }
        );
    }
);


// ==========================
// SERVER
// ==========================

app.listen(
    process.env.PORT || 5000,

    () => {

        console.log(
            "Backend running on http://localhost:5000"
        );

    }
);