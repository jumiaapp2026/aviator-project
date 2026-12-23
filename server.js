<script>
  const BACKEND_URL = 'https://your-render-app.onrender.com/api/stk-push';

  const form = document.querySelector('form');
  const errEl = form.querySelector('.fx-err');
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.textContent = '';

    const phone = form.elements.phone.value.trim();
    const amount = Number(form.elements.amount.value);

    // Client-side validation
    if (!/^(?:0(?:7|1)\d{8}|254(?:7|1)\d{8})$/.test(phone)) {
      errEl.textContent = 'Please enter a valid Kenyan mobile number (e.g., 0712345678).';
      return;
    }

    if (!Number.isFinite(amount) || amount < 200 || amount > 100000) {
      errEl.textContent = 'Amount must be between 200 and 100,000 KES.';
      return;
    }

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending STK push...';

    try {
      const response = await fetch(BACKEND_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone_number: phone,
          amount: amount,
          name: 'John Doe',           // Optional: replace with logged-in user's name
          email: 'johndoe@gmail.com', // Optional: replace with logged-in user's email
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        errEl.textContent = result.error || 'Could not initiate payment.';
      } else {
        errEl.style.color = 'green';
        errEl.textContent = result.message || 'Check your phone to enter your M-Pesa PIN.';
      }
    } catch (err) {
      errEl.textContent = 'Network error. Please try again.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
</script>
