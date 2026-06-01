'use strict';

// constants
const API = '';
const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30'
];

// auth state
let authToken = null;
let doctorInfo = null;

// toast helper
function showToast(msg, type = 'info') {
  const $t = $('#toast');
  $t.text(msg).removeClass('success error info').addClass(type).addClass('show');
  setTimeout(() => $t.removeClass('show'), 3500);
}

// date format
function formatDate(dateStr) {
  if (!dateStr) {
    return '';
  }
  const [y, m, d] = dateStr.split('-');
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// time format
function formatTime(t) {
  const [h, min] = t.split(':');
  const hour = parseInt(h, 10);
  return `${hour > 12 ? hour - 12 : hour}:${min} ${hour >= 12 ? 'PM' : 'AM'}`;
}

//validation
function isValidEmail(email) {
  return /^\S+@\S+\.\S+$/.test(email);
}

function isValidIndianPhone(phone) {
  return /^[6-9]\d{9}$/.test(phone);
}

function isSunday(dateStr) {
  return new Date(dateStr).getUTCDay() === 0;
}

function validateAppointmentForm({ name, email, phone, date, time }) {
  const errors = {};

  if (!name) {
    errors.name = 'Name is required';
  }

  if (!email) {
    errors.email = 'Email is required';
  }
  else if (!isValidEmail(email)) {
    errors.email = 'Valid email is required';
  }

  if (!phone) {
    errors.phone = 'Phone number is required';
  }
  else if (!isValidIndianPhone(phone)) {
    errors.phone = 'Enter a valid 10-digit mobile number';
  }

  if (!date) {
    errors.date = 'Please select a date';
  }
  else if (isSunday(date)) {
    errors.date = 'Appointments are not available on Sundays';
  }

  if (!time) {
    errors.time = 'Please select a time slot';
  }

  return errors;
}

// error check
function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}

// loading button
function setButtonLoading($btn, loadingText, finalHtml) {
  $btn.prop('disabled', true).text(loadingText);
  return function reset() {
    $btn.prop('disabled', false).html(finalHtml);
  };
}

// view switch
function showView(name) {
  $('#patient-view, #login-view, #doctor-view').hide();
  $(`#${name}-view`).show();
}

// patient error clear
function clearPatientErrors() {
  $('#err-name, #err-email, #err-phone, #err-date, #err-time').text('');
}

// doctor error clear
function clearDoctorErrors() {
  $('#d-err-form, #d-err-time').text('');
}

// patient errors
function renderPatientErrors(errors) {
  clearPatientErrors();
  if (errors.name) {
    $('#err-name').text(errors.name);
  }
  if (errors.email) {
    $('#err-email').text(errors.email);
  }
  if (errors.phone) {
    $('#err-phone').text(errors.phone);
  }
  if (errors.date) {
    $('#err-date').text(errors.date);
  }
  if (errors.time) {
    $('#err-time').text(errors.time);
  }
}

// doctor errors
function renderDoctorErrors(errors) {
  clearDoctorErrors();
  if (errors.name || errors.email || errors.phone || errors.date) {
    $('#d-err-form').text(errors.name || errors.email || errors.phone || errors.date);
  }
  if (errors.time) {
    $('#d-err-time').text(errors.time);
  }
}

// reset patient form
function resetPatientForm() {
  $('#booking-form')[0].reset();
  clearPatientErrors();
  $('#selectedTime').val('');
  $('#time-slots-grid').empty();
  $('#slot-date-label').text('');
  $('#slots-loading').hide();
  $('#time-slot-section').hide();
  $('#booking-success').hide();
  $('.booking-card').show();
}

// reset doctor form
function resetDoctorForm() {
  $('#doctor-add-form')[0].reset();
  clearDoctorErrors();
  $('#d-selectedTime').val('');
  $('#d-time-slots-grid').empty();
  $('#d-slot-date-label').text('');
  $('#d-slots-loading').hide();
  $('#d-time-slot-section').hide();
}

// reset login form
function resetLoginForm() {
  $('#login-form')[0].reset();
  $('#err-login').text('');
  $('#loginPassword').attr('type', 'password');
}

// html escape
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// slot picker
function initSlotPicker(dateInputId, slotsGridId, hiddenInputId, loadingId, sectionId, dateLabelId) {
  $(`#${dateInputId}`).on('change', async function () {
    const date = $(this).val();
    if (!date) {
      return;
    }

    $(`#${sectionId}`).hide();
    $(`#${loadingId}`).show();
    $(`#${hiddenInputId}`).val('');

    try {
      const res = await $.get(`${API}/api/appointments/slots?date=${date}`);
      const booked = res.bookedSlots || [];
      const $grid = $(`#${slotsGridId}`).empty();

      $(`#${dateLabelId}`).text(formatDate(date));

      TIME_SLOTS.forEach(slot => {
        const taken = booked.includes(slot);
        const $btn = $('<button>')
          .attr({ type: 'button', disabled: taken })
          .addClass('slot-btn')
          .text(formatTime(slot))
          .data('time', slot);

        if (taken) {
          $btn.attr('title', 'Already booked');
        }
        $grid.append($btn);
      });

      $(`#${loadingId}`).hide();
      $(`#${sectionId}`).show();
    } catch (err) {
      $(`#${loadingId}`).hide();
      showToast('Failed to load available slots. Try again.', 'error');
    }
  });

  $(document).on('click', `#${slotsGridId} .slot-btn`, function () {
    if ($(this).is(':disabled')) {
      return;
    }
    $(`#${slotsGridId} .slot-btn`).removeClass('selected');
    $(this).addClass('selected');
    $(`#${hiddenInputId}`).val($(this).data('time'));
    $('#err-time, #d-err-time').text('');
  });
}

// dashboard panel
function showDashPanel(name) {
  $('#panel-appointments, #panel-add').hide();
  $(`#panel-${name}`).show();
  $('.nav-item').removeClass('active');
  $(`.nav-item[data-view="${name}"]`).addClass('active');

  const titles = {
    appointments: ['Appointments', 'Manage all patient appointments'],
    add: ['Add Appointment', 'Book an appointment on behalf of a patient']
  };

  $('#dash-page-title').text(titles[name][0]);
  $('#dash-page-sub').text(titles[name][1]);
}

// load appointments
async function loadAppointments() {
  const date = $('#filter-date').val();
  const status = $('#filter-status').val();
  let url = `${API}/api/appointments`;
  const params = [];

  if (date) {
    params.push(`date=${date}`);
  }
  if (status) {
    params.push(`status=${status}`);
  }
  if (params.length) {
    url += '?' + params.join('&');
  }

  $('#appointments-loading').show();
  $('#appointments-table-wrap').hide();

  try {
    const res = await $.ajax({
      url,
      headers: { Authorization: `Bearer ${authToken}` }
    });
    renderAppointmentsTable(res.appointments || []);
  } catch (err) {
    showToast('Failed to load appointments', 'error');
  } finally {
    $('#appointments-loading').hide();
    $('#appointments-table-wrap').show();
  }
}

// render table
function renderAppointmentsTable(appts) {
  const $tbody = $('#appointments-tbody').empty();

  if (!appts.length) {
    $('#appointments-empty').show();
    $tbody.closest('table').hide();
    return;
  }

  $('#appointments-empty').hide();
  $tbody.closest('table').show();

  appts.forEach(a => {
    const statusBadge = {
      pending: '<span class="badge badge-pending">Pending</span>',
      confirmed: '<span class="badge badge-confirmed">Confirmed</span>',
      cancelled: '<span class="badge badge-cancelled">Cancelled</span>'
    }[a.status] || '';

    const bookedBadge = a.bookedBy === 'doctor'
      ? '<span class="badge badge-doctor">Doctor</span>'
      : '<span class="badge badge-patient">Patient</span>';

    $tbody.append(`
      <tr data-id="${a._id}">
        <td class="patient-cell">
          <strong>${escHtml(a.patientName)}</strong>
          <span>${escHtml(a.patientEmail)}</span>
        </td>
        <td>${escHtml(a.patientPhone)}</td>
        <td class="datetime-cell">
          <strong>${formatDate(a.date)}</strong>
          <span>${formatTime(a.time)}</span>
        </td>
        <td>${escHtml(a.reason || 'General Consultation')}</td>
        <td>${statusBadge}</td>
        <td>${bookedBadge}</td>
        <td class="table-actions">
          <select class="action-select status-select" data-id="${a._id}">
            <option value="pending" ${a.status === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="confirmed" ${a.status === 'confirmed' ? 'selected' : ''}>Confirm</option>
            <option value="cancelled" ${a.status === 'cancelled' ? 'selected' : ''}>Cancel</option>
          </select>
          <button class="btn-icon btn-delete" data-id="${a._id}" title="Delete appointment">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
          </button>
        </td>
      </tr>
    `);
  });
}

// slot picker
$(document).ready(function () {
  const today = new Date().toISOString().split('T')[0];
  $('#appointmentDate, #d-date').attr('min', today);
});

// sunday validation
handleSundayOnDateChange('#appointmentDate', '#err-date', '#time-slots-grid', '#time-slot-section');
handleSundayOnDateChange('#d-date', '#d-err-form', '#d-time-slots-grid', '#d-time-slot-section');


function handleSundayOnDateChange(inputSelector, errSelector, gridSelector, sectionSelector) {
  $(inputSelector).on('change', function () {
    const val = $(this).val();
    if (!val) {
      return;
    }

    if (isSunday(val)) {
      $(errSelector).text('Appointments are not available on Sundays. Please pick another day.');
      $(this).val('');
      $(gridSelector).empty();
      $(sectionSelector).hide();
      return;
    }

    $(errSelector).text('');
  });
}

// book appointment
initSlotPicker('appointmentDate', 'time-slots-grid', 'selectedTime', 'slots-loading', 'time-slot-section', 'slot-date-label');
initSlotPicker('d-date', 'd-time-slots-grid', 'd-selectedTime', 'd-slots-loading', 'd-time-slot-section', 'd-slot-date-label');

// book appointment
$('#booking-form').on('submit', async function (e) {
  e.preventDefault();

  const payload = {
    name: $('#patientName').val().trim(),
    email: $('#patientEmail').val().trim(),
    phone: $('#patientPhone').val().trim(),
    date: $('#appointmentDate').val(),
    time: $('#selectedTime').val()
  };
  const reason = $('#reason').val().trim();

  const errors = validateAppointmentForm(payload);
  renderPatientErrors(errors);
  if (hasErrors(errors)) {
    return;
  }

  const $btn = $('#submit-btn');
  const resetBtn = setButtonLoading(
    $btn,
    'Booking...',
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg> Confirm Appointment'
  );

  try {
    await $.ajax({
      url: `${API}/api/appointments/book`,
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({
        patientName: payload.name,
        patientEmail: payload.email,
        patientPhone: payload.phone,
        date: payload.date,
        time: payload.time,
        reason
      })
    });

    $('.booking-card').hide();
    $('#booking-success').show();
    $('#success-details').text(`Your appointment is confirmed for ${formatDate(payload.date)} at ${formatTime(payload.time)}.`);
  } catch (err) {
    const msg = err.responseJSON?.message || 'Failed to book appointment. Please try again.';
    showToast(msg, 'error');
  } finally {
    resetBtn();
  }
});

// book another
$('#book-another').on('click', resetPatientForm);

// go to login
$('#go-to-login').on('click', function (e) {
  e.preventDefault();
  resetLoginForm();
  showView('login');
});

// back to patient
$('#back-to-patient').on('click', function (e) {
  e.preventDefault();
  resetPatientForm();
  resetLoginForm();
  showView('patient');
});

// doctor login
$('#login-form').on('submit', async function (e) {
  e.preventDefault();
  $('#err-login').text('');

  const email = $('#loginEmail').val().trim();
  const password = $('#loginPassword').val();

  if (!email || !password) {
    $('#err-login').text('Email and password are required');
    return;
  }

  const $btn = $('#login-btn');
  const resetBtn = setButtonLoading($btn, 'Signing in...', 'Sign In');

  try {
    const res = await $.ajax({
      url: `${API}/api/auth/login`,
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({ email, password })
    });

    authToken = res.token;
    doctorInfo = res.doctor;

    $('#sidebar-doctor-name').text(doctorInfo.name);
    $('#sidebar-doctor-spec').text(doctorInfo.specialization || 'General Physician');
    $('#doctor-avatar').text(doctorInfo.name.charAt(0).toUpperCase());

    showView('doctor');
    showDashPanel('appointments');
    loadAppointments();
  } catch (err) {
    const msg = err.responseJSON?.message || 'Login failed. Check your credentials.';
    $('#err-login').text(msg);
  } finally {
    resetBtn();
  }
});

// password toggle
$('.password-toggle').on('click', function () {
  const $input = $('#loginPassword');
  const type = $input.attr('type') === 'password' ? 'text' : 'password';
  $input.attr('type', type);
});

// logout
$('#logout-btn').on('click', function () {
  authToken = null;
  doctorInfo = null;
  resetLoginForm();
  resetDoctorForm();
  resetPatientForm();
  showView('patient');
  showToast('Logged out successfully', 'info');
});

// side panel
$(document).on('click', '.nav-item', function (e) {
  e.preventDefault();
  const view = $(this).data('view');
  showDashPanel(view);
  if (view === 'appointments') {
    loadAppointments();
  }
});

// status update
$(document).on('change', '.status-select', async function () {
  const id = $(this).data('id');
  const status = $(this).val();

  try {
    await $.ajax({
      url: `${API}/api/appointments/${id}/status`,
      method: 'PATCH',
      contentType: 'application/json',
      data: JSON.stringify({ status }),
      headers: { Authorization: `Bearer ${authToken}` }
    });
    showToast('Status updated', 'success');
    loadAppointments();
  } catch (err) {
    showToast('Failed to update status', 'error');
    loadAppointments();
  }
});

// delete appointment
$(document).on('click', '.btn-delete', async function () {
  const id = $(this).data('id');
  if (!confirm('Are you sure you want to delete this appointment?')) {
    return;
  }

  try {
    await $.ajax({
      url: `${API}/api/appointments/${id}`,
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` }
    });
    showToast('Appointment deleted', 'success');
    loadAppointments();
  } catch (err) {
    showToast('Failed to delete appointment', 'error');
  }
});

// filters
$('#apply-filters').on('click', loadAppointments);
$('#clear-filters').on('click', function () {
  $('#filter-date').val('');
  $('#filter-status').val('');
  loadAppointments();
});

// add appointment
$('#doctor-add-form').on('submit', async function (e) {
  e.preventDefault();
  $('#d-err-form, #d-err-time').text('');

  const payload = {
    name: $('#d-patientName').val().trim(),
    email: $('#d-patientEmail').val().trim(),
    phone: $('#d-patientPhone').val().trim(),
    date: $('#d-date').val(),
    time: $('#d-selectedTime').val()
  };
  const reason = $('#d-reason').val().trim();

  const errors = validateAppointmentForm(payload);
  renderDoctorErrors(errors);
  if (hasErrors(errors)) {
    return;
  }

  const $btn = $('#d-submit-btn');
  const resetBtn = setButtonLoading(
    $btn,
    'Adding...',
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg> Add Appointment'
  );

  try {
    await $.ajax({
      url: `${API}/api/appointments`,
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({
        patientName: payload.name,
        patientEmail: payload.email,
        patientPhone: payload.phone,
        date: payload.date,
        time: payload.time,
        reason
      }),
      headers: { Authorization: `Bearer ${authToken}` }
    });

    showToast('Appointment added successfully!', 'success');
    resetDoctorForm();
    showDashPanel('appointments');
    loadAppointments();
  } catch (err) {
    const msg = err.responseJSON?.message || 'Failed to add appointment';
    $('#d-err-form').text(msg);
    showToast(msg, 'error');
  } finally {
    resetBtn();
  }
});