import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, AlertTriangle, Building2, CalendarDays,
  DollarSign, MapPin, Package, Tag, User
} from 'lucide-react';
import { Button, Card } from '../components/UI';
import ShareDealModal from '../components/ShareDealModal';
import useStore from '../store/useStore';
import { PLANS, calculateEscrowFee } from '../data/seedData';

const CONDITIONS = ['New', 'Like New', 'Used', 'For Parts'];
const TRANSACTION_TYPES = [
  { id: 'item', label: 'Buy an item', description: 'A physical item that needs delivery', icon: Package },
  { id: 'reservation', label: 'Reserve a place or room', description: 'Hold a room, venue, or place for selected dates', icon: CalendarDays },
  { id: 'rental', label: 'Rent a place or room', description: 'Book a stay or rental for selected dates', icon: Building2 },
];

export default function CreateTransaction() {
  const navigate = useNavigate();
  const { user, addTransaction, addToast, transactions } = useStore();
  const plan = PLANS[user.plan] || PLANS.free;

  const [createdTxnId, setCreatedTxnId] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);

  const [form, setForm] = useState({
    transactionType: '',
    itemName: '',
    location: '',
    bookingStart: '',
    bookingEnd: '',
    price: '',
    condition: 'Used',
    role: 'buyer',
    counterparty: '',
  });

  const isBooking = form.transactionType === 'reservation' || form.transactionType === 'rental';
  const isItem = form.transactionType === 'item';
  const bookingDatesValid = !isBooking || (
    form.bookingStart &&
    form.bookingEnd &&
    new Date(form.bookingEnd) > new Date(form.bookingStart)
  );
  const price = parseFloat(form.price) || 0;
  const freeRemaining = Math.max(0, plan.freeTxPerMonth - (user.freeTxUsed || 0));
  const isFree = freeRemaining > 0;
  const actualFee = calculateEscrowFee(price, user.plan, isFree);
  const total = price + actualFee;
  const feeRatePercent = price >= 15000 ? '0.5%' : (user.plan === 'premium' ? '1.0%' : '1.5%');
  const exceedsLimit = price > (plan.dailyLimit - (user.dailySpent || 0));

  const handleSubmit = () => {
    if (!form.transactionType || !form.itemName || !form.price || !form.counterparty ||
      (isBooking && (!form.location || !bookingDatesValid))) {
      addToast('Please fill in all required fields', 'warning');
      return;
    }
    if (!user.verified) {
      addToast('Please complete identity verification first', 'warning');
      navigate('/verify');
      return;
    }
    if (exceedsLimit) {
      addToast('Price exceeds your daily limit!', 'error');
      return;
    }

    const txnId = addTransaction({
      transactionType: form.transactionType,
      itemName: form.itemName,
      location: isBooking ? form.location : '',
      bookingStart: isBooking ? form.bookingStart : '',
      bookingEnd: isBooking ? form.bookingEnd : '',
      itemPhoto: null,
      price,
      condition: isItem ? form.condition : null,
      role: form.role,
      counterparty: form.counterparty.replace('@', ''),
      counterpartyPhone: '',
      fee: actualFee,
    });

    setCreatedTxnId(txnId);
    setShowShareModal(true);
  };

  const createdTxn = transactions.find((t) => t.id === createdTxnId);
  const formatCurrency = (n) => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2 });
  const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const isFormReady = form.transactionType && form.itemName && price > 0 &&
    form.counterparty && (!isBooking || (form.location && bookingDatesValid));
  const transactionLabel = TRANSACTION_TYPES.find((type) => type.id === form.transactionType)?.label || 'Transaction';

  return (
    <div className="p-3.5 sm:p-4 space-y-3.5 pb-6">
      <div className="flex items-center gap-2 mb-1">
        <button
          onClick={() => navigate('/dashboard')}
          className="w-8 h-8 rounded-xl bg-surface-alt flex items-center justify-center hover:bg-border transition-all shrink-0 active:scale-95"
        >
          <ArrowLeft className="w-4 h-4 text-text-secondary" />
        </button>
        <div>
          <h1 className="text-base font-extrabold text-text">Create a transaction</h1>
          <p className="text-[11px] text-text-muted">Choose what this deal is for to get started.</p>
        </div>
      </div>

      <Card className="!p-3.5 space-y-2.5">
        <div>
          <h2 className="text-xs font-bold text-text-secondary">What is this transaction for?</h2>
          <p className="text-[10px] text-text-muted mt-0.5">Choose an item purchase or a place booking.</p>
        </div>
        <div className="grid gap-2">
          {TRANSACTION_TYPES.map(({ id, label, description, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={form.transactionType === id}
              onClick={() => updateForm('transactionType', id)}
              className={`flex items-center gap-3 p-3 rounded-xl text-left border transition-all ${
                form.transactionType === id
                  ? 'bg-primary/5 border-primary ring-1 ring-primary/20'
                  : 'bg-surface-alt border-border hover:border-primary/40'
              }`}
            >
              <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                form.transactionType === id ? 'bg-primary text-white' : 'bg-surface text-primary'
              }`}>
                <Icon className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-text">{label}</span>
                <span className="block text-[10px] text-text-muted mt-0.5">{description}</span>
              </span>
            </button>
          ))}
        </div>
      </Card>

      {form.transactionType && (
        <>
      {/* Role Selection */}
      <Card className="!p-3">
        <label className="text-xs font-bold text-text-secondary mb-1.5 block">
          I am creating this {isBooking ? 'booking' : 'deal'} as:
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, role: 'buyer' }))}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
              form.role === 'buyer'
                ? 'bg-primary text-white border-primary shadow-xs'
                : 'bg-surface-alt text-text-secondary border-border hover:bg-border/60'
            }`}
          >
            {isBooking ? '🏠 Guest / renter' : '🛒 Buyer'}
          </button>
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, role: 'seller' }))}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
              form.role === 'seller'
                ? 'bg-primary text-white border-primary shadow-xs'
                : 'bg-surface-alt text-text-secondary border-border hover:bg-border/60'
            }`}
          >
            {isBooking ? '🗝️ Host' : '🏪 Seller'}
          </button>
        </div>
      </Card>

      {/* Item or place details */}
      <Card className="!p-3.5 space-y-3">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-text-secondary mb-1" htmlFor="item-name">
            {isBooking ? <Building2 className="w-3.5 h-3.5 text-primary" /> : <Package className="w-3.5 h-3.5 text-primary" />}
            {isBooking ? 'Place or room name *' : 'Item name *'}
          </label>
          <input
            id="item-name"
            type="text"
            className="w-full px-3 py-2 rounded-xl bg-surface-alt border border-border text-xs font-medium text-text placeholder:text-text-muted focus:border-primary outline-none"
            placeholder={isBooking ? 'e.g., Seaside Studio Room' : 'e.g., Nintendo Switch OLED'}
            value={form.itemName}
            onChange={(e) => updateForm('itemName', e.target.value)}
          />
        </div>

        {isBooking && (
          <>
            <div>
              <label className="flex items-center gap-1 text-xs font-bold text-text-secondary mb-1" htmlFor="booking-location">
                <MapPin className="w-3.5 h-3.5 text-primary" /> Address or location *
              </label>
              <input
                id="booking-location"
                type="text"
                className="w-full px-3 py-2 rounded-xl bg-surface-alt border border-border text-xs font-medium text-text placeholder:text-text-muted focus:border-primary outline-none"
                placeholder="e.g., Iloilo City"
                value={form.location}
                onChange={(e) => updateForm('location', e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="flex items-center gap-1 text-xs font-bold text-text-secondary mb-1" htmlFor="booking-start">
                  <CalendarDays className="w-3.5 h-3.5 text-primary" /> {form.transactionType === 'reservation' ? 'Reservation starts *' : 'Rental starts *'}
                </label>
                <input
                  id="booking-start"
                  type="datetime-local"
                  className="w-full min-w-0 px-2 py-2 rounded-xl bg-surface-alt border border-border text-[10px] font-medium text-text focus:border-primary outline-none"
                  value={form.bookingStart}
                  onChange={(e) => updateForm('bookingStart', e.target.value)}
                />
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-bold text-text-secondary mb-1" htmlFor="booking-end">
                  <CalendarDays className="w-3.5 h-3.5 text-primary" /> {form.transactionType === 'reservation' ? 'Reservation ends *' : 'Rental ends *'}
                </label>
                <input
                  id="booking-end"
                  type="datetime-local"
                  min={form.bookingStart || undefined}
                  className="w-full min-w-0 px-2 py-2 rounded-xl bg-surface-alt border border-border text-[10px] font-medium text-text focus:border-primary outline-none"
                  value={form.bookingEnd}
                  onChange={(e) => updateForm('bookingEnd', e.target.value)}
                />
              </div>
            </div>
            {form.bookingStart && form.bookingEnd && !bookingDatesValid && (
              <p className="text-[10px] text-red-600" role="alert">The end date and time must be after the start.</p>
            )}
          </>
        )}

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-text-secondary mb-1" htmlFor="price">
              <DollarSign className="w-3.5 h-3.5 text-primary" /> {isBooking ? 'Total booking amount (PHP) *' : 'Price (PHP) *'}
            </label>
            <input
              id="price"
              type="number"
              className="w-full px-3 py-2 rounded-xl bg-surface-alt border border-border text-xs font-semibold text-text placeholder:text-text-muted focus:border-primary outline-none"
              placeholder={isBooking ? 'Total for selected dates' : 'e.g., 8500'}
              value={form.price}
              onChange={(e) => updateForm('price', e.target.value)}
            />
          </div>

          {isItem && <div>
            <label className="flex items-center gap-1 text-xs font-bold text-text-secondary mb-1" htmlFor="condition">
              <Tag className="w-3.5 h-3.5 text-primary" /> Condition
            </label>
            <select
              id="condition"
              className="w-full px-2.5 py-2 rounded-xl bg-surface-alt border border-border text-xs font-medium text-text focus:border-primary outline-none"
              value={form.condition}
              onChange={(e) => updateForm('condition', e.target.value)}
            >
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>}
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-text-secondary mb-1" htmlFor="counterparty">
            <User className="w-3.5 h-3.5 text-primary" /> {isBooking ? 'Host / guest username or phone *' : 'Counterparty username or phone *'}
          </label>
          <input
            id="counterparty"
            type="text"
            className="w-full px-3 py-2 rounded-xl bg-surface-alt border border-border text-xs font-medium text-text placeholder:text-text-muted focus:border-primary outline-none"
            placeholder="e.g., maria_santos or 09171234567"
            value={form.counterparty}
            onChange={(e) => updateForm('counterparty', e.target.value)}
          />
        </div>
      </Card>

      {/* Escrow Fee Calculation */}
      {price > 0 && (
        <Card className="!p-3.5 bg-gradient-to-br from-primary/[0.04] to-transparent border-primary/20">
          <h3 className="text-xs font-bold text-text-secondary mb-2">Escrow pricing summary</h3>
          <div className="text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-text-muted">{isBooking ? 'Booking amount' : 'Item subtotal'}</span>
              <span className="font-semibold">{formatCurrency(price)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">
                Escrow Protection Fee {isFree ? '(Free deal used)' : `(${feeRatePercent})`}
              </span>
              <span className={isFree ? 'text-accent-green font-bold' : 'font-semibold'}>
                {isFree ? '₱0.00 FREE' : formatCurrency(actualFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-1 font-bold text-text">
              <span>Total escrow amount</span>
              <span className="text-primary font-black">{formatCurrency(total)}</span>
            </div>
          </div>
        </Card>
      )}

      {exceedsLimit && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-accent-red" />
          <span>Amount exceeds your daily limit of {formatCurrency(plan.dailyLimit)}.</span>
        </div>
      )}

      <Button
        variant="primary"
        size="lg"
        className="w-full text-xs font-bold"
        disabled={!isFormReady || exceedsLimit}
        onClick={handleSubmit}
      >
        Create {transactionLabel} & Generate Counterparty Link
        <ArrowRight className="w-4 h-4 ml-1" />
      </Button>

      {/* Share Deal Modal */}
      {createdTxn && (
        <ShareDealModal
          isOpen={showShareModal}
          onClose={() => {
            setShowShareModal(false);
            navigate(`/reverify/${createdTxnId}`);
          }}
          txn={createdTxn}
        />
      )}
        </>
      )}
    </div>
  );
}
