import { Link } from '@tanstack/react-router';
import reactLogo from '../assets/react.svg';
import viteLogo from '/vite.svg';

export const Navbar = () => {
  return (
    <div className="navbar">
      <img className="logo" src={viteLogo} />
      <img className="logo react spin" src={reactLogo} />
      <div className="align-right">
        <Link to="/">Home</Link>
        <Link to="/users">Users</Link>
        <Link to="/about">About</Link>
      </div>
    </div>
  );
};
