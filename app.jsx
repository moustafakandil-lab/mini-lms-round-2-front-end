import {
    useState,
    useEffect
} from "react";

import {
    BrowserRouter,
    Routes,
    Route,
    Link,
    useNavigate,
    useSearchParams
} from "react-router-dom";


// =================================
// LOGIN
// =================================

function Login() {

    const navigate =
        useNavigate();

    const [
        email,
        setEmail
    ] = useState("");

    const [
        password,
        setPassword
    ] = useState("");

    const [
        message,
        setMessage
    ] = useState("");


    const login =
        async () => {

            try {

                const response =
                    await fetch(
                        "http://localhost:5000/api/login",
                        {
                            method:
                                "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            credentials:
                                "include",

                            body:
                                JSON.stringify({
                                    email,
                                    password
                                })
                        }
                    );


                const data =
                    await response.json();


                if (!response.ok) {

                    setMessage(
                        data.message
                    );

                    return;
                }


                if (
                    data.user.role
                    ===
                    "admin"
                ) {

                    navigate(
                        "/admin"
                    );

                } else {

                    navigate(
                        "/learner"
                    );
                }


            } catch {

                setMessage(
                    "Cannot connect to backend."
                );
            }
        };


    return (

        <div className="page">

            <div className="card">

                <h1>
                    Mini LMS
                </h1>

                <h2>
                    Login
                </h2>


                {message && (

                    <div className="message">
                        {message}
                    </div>

                )}


                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={
                        e =>
                            setEmail(
                                e.target.value
                            )
                    }
                />


                <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={
                        e =>
                            setPassword(
                                e.target.value
                            )
                    }
                />


                <button
                    onClick={login}
                >
                    Login
                </button>


                <div className="divider">
                    OR
                </div>


                <button
                    className="google"
                    onClick={() => {

                        window.location.href =
                            "http://localhost:5000/auth/google";

                    }}
                >
                    Continue with Google
                </button>


                <button
                    className="github"
                    onClick={() => {

                        window.location.href =
                            "http://localhost:5000/auth/github";

                    }}
                >
                    Continue with GitHub
                </button>


                <p>

                    Don't have an account?

                    <Link to="/signup">
                        {" "}Sign Up
                    </Link>

                </p>

            </div>

        </div>
    );
}


// =================================
// SIGNUP
// =================================

function Signup() {

    const navigate =
        useNavigate();


    const [
        name,
        setName
    ] = useState("");


    const [
        email,
        setEmail
    ] = useState("");


    const [
        password,
        setPassword
    ] = useState("");


    const [
        message,
        setMessage
    ] = useState("");


    const signup =
        async () => {

            try {

                const response =
                    await fetch(
                        "http://localhost:5000/api/signup",
                        {
                            method:
                                "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body:
                                JSON.stringify({
                                    name,
                                    email,
                                    password
                                })
                        }
                    );


                const data =
                    await response.json();


                setMessage(
                    data.message
                );


                if (
                    response.ok
                ) {

                    setTimeout(
                        () => {

                            navigate("/");

                        },
                        2000
                    );
                }


            } catch {

                setMessage(
                    "Signup failed."
                );
            }
        };


    return (

        <div className="page">

            <div className="card">

                <h1>
                    Create Account
                </h1>


                {message && (

                    <div className="message">
                        {message}
                    </div>

                )}


                <input
                    placeholder="Name"
                    value={name}
                    onChange={
                        e =>
                            setName(
                                e.target.value
                            )
                    }
                />


                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={
                        e =>
                            setEmail(
                                e.target.value
                            )
                    }
                />


                <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={
                        e =>
                            setPassword(
                                e.target.value
                            )
                    }
                />


                <button
                    onClick={signup}
                >
                    Create Account
                </button>


                <p>

                    Already have an account?

                    <Link to="/">
                        {" "}Login
                    </Link>

                </p>

            </div>

        </div>
    );
}


// =================================
// VERIFY EMAIL
// =================================

function VerifyEmail() {

    const [
        searchParams
    ] = useSearchParams();


    const [
        message,
        setMessage
    ] = useState(
        "Checking your email..."
    );


    useEffect(
        () => {

            const token =
                searchParams.get(
                    "token"
                );


            if (!token) {

                setMessage(
                    "Invalid verification link."
                );

                return;
            }


            fetch(
                `http://localhost:5000/api/verify-email?token=${token}`
            )
                .then(
                    response =>
                        response.json()
                )
                .then(
                    data =>
                        setMessage(
                            data.message
                        )
                )
                .catch(
                    () =>
                        setMessage(
                            "Verification failed."
                        )
                );

        },
        []
    );


    return (

        <div className="page">

            <div className="card">

                <h1>
                    Email Verification
                </h1>

                <p>
                    {message}
                </p>


                <Link to="/">
                    Go to Login
                </Link>

            </div>

        </div>
    );
}


// =================================
// ADMIN
// =================================

function Admin() {

    return (

        <div className="page">

            <div className="card">

                <h1>
                    Admin Dashboard
                </h1>

                <p>
                    Welcome Admin.
                </p>

                <Logout />

            </div>

        </div>
    );
}


// =================================
// LEARNER
// =================================

function Learner() {

    return (

        <div className="page">

            <div className="card">

                <h1>
                    Learner Dashboard
                </h1>

                <p>
                    Welcome Learner.
                </p>


                <Link to="/courses">
                    View Courses
                </Link>


                <Logout />

            </div>

        </div>
    );
}


// =================================
// COURSES
// =================================

function Courses() {

    const [
        message,
        setMessage
    ] = useState("");


    const startCourse =
        async () => {

            const response =
                await fetch(
                    "http://localhost:5000/api/start-course",
                    {
                        method:
                            "POST",

                        credentials:
                            "include"
                    }
                );


            const data =
                await response.json();


            setMessage(
                data.message
            );
        };


    return (

        <div className="page">

            <div className="card">

                <h1>
                    Available Courses
                </h1>


                <p>
                    JavaScript Basics
                </p>


                <button
                    onClick={
                        startCourse
                    }
                >
                    Start Course
                </button>


                {message && (

                    <div className="message">
                        {message}
                    </div>

                )}

            </div>

        </div>
    );
}


// =================================
// LOGOUT
// =================================

function Logout() {

    const navigate =
        useNavigate();


    const logout =
        async () => {

            await fetch(
                "http://localhost:5000/api/logout",
                {
                    method:
                        "POST",

                    credentials:
                        "include"
                }
            );


            navigate("/");
        };


    return (

        <button
            onClick={logout}
        >
            Logout
        </button>
    );
}


// =================================
// APP
// =================================

function App() {

    return (

        <BrowserRouter>

            <Routes>

                <Route
                    path="/"
                    element={
                        <Login />
                    }
                />


                <Route
                    path="/signup"
                    element={
                        <Signup />
                    }
                />


                <Route
                    path="/verify-email"
                    element={
                        <VerifyEmail />
                    }
                />


                <Route
                    path="/admin"
                    element={
                        <Admin />
                    }
                />


                <Route
                    path="/learner"
                    element={
                        <Learner />
                    }
                />


                <Route
                    path="/courses"
                    element={
                        <Courses />
                    }
                />

            </Routes>

        </BrowserRouter>
    );
}


export default App;