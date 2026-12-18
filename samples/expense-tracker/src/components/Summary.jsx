import React from 'react';
import { formatMoney } from '../utils/format';
import './Summary.css';

export default class Summary extends React.Component {
  state = { showPaid: true };

  toggle = () => this.setState(s => ({ showPaid: !s.showPaid }));

  render() {
    const { expenses } = this.props;
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    const paid = expenses.filter(e => e.paid).reduce((s, e) => s + e.amount, 0);
    return (
      <section className="summary">
        <div className="summary-row">
          <span className="summary-label">Total</span>
          <span className="summary-value">{formatMoney(total)}</span>
        </div>
        {this.state.showPaid && (
          <div className="summary-row">
            <span className="summary-label">Paid</span>
            <span className="summary-value">{formatMoney(paid)}</span>
          </div>
        )}
        <div className="summary-note">{expenses.length} expenses · {formatMoney(total - paid)} left to pay</div>
        <button className="link-button" onClick={this.toggle}>{this.state.showPaid ? 'Hide paid' : 'Show paid'}</button>
      </section>
    );
  }
}
