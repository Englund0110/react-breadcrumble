import { NavLink } from "react-router-dom";
import reactLogo from "../assets/react.svg";
import viteLogo from "/vite.svg";

export const Navbar = () => {
  return (
    <div className="navbar">
      <img className="logo" src={viteLogo} />
      <img className="logo react spin" src={reactLogo} />
      <div className="align-right">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/users">Users</NavLink>
        <NavLink to="/about">About</NavLink>
      </div>
    </div>
  );
};
