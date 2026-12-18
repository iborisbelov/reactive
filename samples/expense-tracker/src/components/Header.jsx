import logo from '../assets/logo.svg';
import './Header.css';

export default function Header({ count }) {
  return (
    <header className="header">
      <img className="logo" src={logo} alt="Logo" />
      <div>
        <h1 className="title">Expenses</h1>
        <p className="subtitle">{count} tracked this month</p>
      </div>
    </header>
  );
}
