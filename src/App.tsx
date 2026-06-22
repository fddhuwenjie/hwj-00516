import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import Volunteers from "@/pages/Volunteers";
import Projects from "@/pages/Projects";
import Registrations from "@/pages/Registrations";
import SignIn from "@/pages/SignIn";
import Certificates from "@/pages/Certificates";
import Statistics from "@/pages/Statistics";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/volunteers" element={<Volunteers />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/registrations" element={<Registrations />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/certificates" element={<Certificates />} />
          <Route path="/statistics" element={<Statistics />} />
        </Route>
      </Routes>
    </Router>
  );
}
