    
        // Get product information from URL parameters (uses `price` param)
        function getUrlParameter(name) {
            name = name.replace(/[[\]]/g, '\\$&');
            var regex = new RegExp('[?&]' + name + '(=([^&#]*)|&|#|$)');
            var results = regex.exec(window.location.href);
            if (!results) return '';
            if (!results[2]) return '';
            return decodeURIComponent(results[2].replace(/\+/g, ' '));
        }

        // Ensure price string has a leading $ and two decimals
        function formatPrice(p) {
            if (p === undefined || p === null) return '$0.00';
            var s = String(p).trim();
            if (s === '') return '$0.00';
            // Remove anything that's not digit, dot or minus
            s = s.replace(/[^0-9.\-]/g, '');
            if (s === '') return '$0.00';
            var num = parseFloat(s);
            if (isNaN(num)) return '$0.00';
            return '$' + num.toFixed(2);
        }

        document.addEventListener('DOMContentLoaded', function() {
            var productName = getUrlParameter('product') || 'Product Name';
            var rawPrice = getUrlParameter('price');
            var productPrice = formatPrice(rawPrice);

            var elName = document.getElementById('productName');
            var elPrice = document.getElementById('productPrice');
            var elHiddenName = document.getElementById('hiddenProductName');
            var elHiddenPrice = document.getElementById('hiddenProductPrice');

            if (elName) elName.textContent = productName;
            if (elPrice) elPrice.textContent = productPrice;
            if (elHiddenName) elHiddenName.value = productName;
            if (elHiddenPrice) elHiddenPrice.value = productPrice;

            // Initialize EmailJS if available
            if (typeof emailjs !== 'undefined' && typeof emailjs.init === 'function') {
                try {
                    // Updated public key (provided by user)
                    emailjs.init('AfYd2mQcR2DQXQ-cv');
                } catch (err) {
                    console.warn('EmailJS init failed:', err);
                }
            }

            // Attach submit handler
            var form = document.getElementById('orderForm');
            if (!form) return;

            form.addEventListener('submit', function(e) {
                e.preventDefault();
                // Clear previous validation UI
                var valSummary = document.getElementById('validationSummary');
                if (valSummary) { valSummary.style.display = 'none'; valSummary.innerHTML = ''; }
                var invalidEls = document.querySelectorAll('.is-invalid');
                invalidEls.forEach(function(el){ el.classList.remove('is-invalid'); });

                // Read current form values (used by validation and submit)
                var submitBtn = document.querySelector('.btn-order');
                var originalText = submitBtn ? submitBtn.innerHTML : null;

                var productNameVal = (elHiddenName && elHiddenName.value) || productName;
                var productPriceVal = (elHiddenPrice && elHiddenPrice.value) || productPrice;
                var fullName = document.getElementById('fullName').value;
                var email = document.getElementById('email').value;
                var phone = document.getElementById('phone').value;
                var quantity = document.getElementById('quantity').value || '1';
                var size = document.getElementById('size').value || '';
                var address1 = document.getElementById('address1').value || '';
                var poBox = document.getElementById('poBox').value || '';
                var city = document.getElementById('city').value || '';
                var state = document.getElementById('state').value || '';
                var postal = document.getElementById('postal').value || '';
                var countryEl = document.getElementById('country');
                var country = '';
                if (countryEl) {
                    // Prefer explicit value, otherwise fall back to the option's text
                    country = countryEl.value && countryEl.value.trim()
                        ? countryEl.value.trim()
                        : (countryEl.options && countryEl.selectedIndex >= 0
                            ? (countryEl.options[countryEl.selectedIndex].text || '')
                            : '');
                }
                var message = document.getElementById('message').value || 'No additional message';

                // Client-side validation
                var errors = [];
                function markInvalid(id, msg) {
                    var el = document.getElementById(id);
                    if (el) el.classList.add('is-invalid');
                    errors.push(msg);
                }

                // Required fields
                var emailVal = document.getElementById('email').value || '';
                var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!fullName || fullName.trim() === '') markInvalid('fullName', 'Full name is required.');
                if (!emailVal || !emailRegex.test(emailVal)) markInvalid('email', 'A valid email address is required.');
                if (!phone || phone.trim() === '') markInvalid('phone', 'Phone number is required.');
                if (!quantity || Number(quantity) < 1) markInvalid('quantity', 'Quantity must be at least 1.');
                if (!address1 || address1.trim() === '') markInvalid('address1', 'Address Line 1 is required.');
                if (!city || city.trim() === '') markInvalid('city', 'City is required.');
                if (!postal || postal.trim() === '') markInvalid('postal', 'Postal code is required.');
                if (!country || country.trim() === '') markInvalid('country', 'Country is required.');

                if (errors.length) {
                    if (valSummary) {
                        valSummary.style.display = 'block';
                        valSummary.innerHTML = '<strong>Please fix the following:</strong><ul>' + errors.map(function(e){ return '<li>' + e + '</li>'; }).join('') + '</ul>';
                        // focus first invalid
                        var firstInvalid = document.querySelector('.is-invalid');
                        if (firstInvalid) firstInvalid.focus();
                    } else {
                        alert('Please fix the form errors: ' + errors.join(', '));
                    }
                    if (submitBtn) { submitBtn.innerHTML = originalText; submitBtn.disabled = false; }
                    return;
                }
                if (submitBtn) {
                    submitBtn.innerHTML = '<i class="fa fa-spinner fa-spin"></i> Sending Order...';
                    submitBtn.disabled = true;
                }

                var templateParams = {
                    to_email: 'girmatensae18@gmail.com',
                    product_name: productNameVal,
                    product_price: productPriceVal,
                    customer_name: fullName,
                    customer_email: email,
                    customer_phone: phone,
                    quantity: quantity,
                    size: size,
                    address_line1: address1,
                    po_box: poBox,
                    city: city,
                    state: state,
                    postal_code: postal,
                    country: country,
                    customer_message: message,
                    order_date: new Date().toLocaleString()
                };

                // Debug: log country and full payload so we can verify values in the console
                if (window && window.console && typeof console.log === 'function') {
                    console.log('Order submit - country value:', country);
                    console.log('Order submit - templateParams:', templateParams);
                }

                function fallbackToMailto() {
                    var subject = 'New Order from ' + fullName + ' - ' + productNameVal;
                    var body = 'ORDER DETAILS:\n\n' +
                              'Product: ' + productNameVal + '\n' +
                              'Price: ' + productPriceVal + '\n' +
                              'Quantity: ' + quantity + '\n' +
                              'Size: ' + size + '\n\n' +
                              'CUSTOMER INFORMATION:\n' +
                              'Name: ' + fullName + '\n' +
                              'Email: ' + email + '\n' +
                              'Phone: ' + phone + '\n' +
                              'Address Line 1: ' + address1 + '\n' +
                              'PO Box / Line 2: ' + poBox + '\n' +
                              'City: ' + city + '\n' +
                              'State/Region: ' + state + '\n' +
                              'Postal Code: ' + postal + '\n' +
                              'Country: ' + country + '\n\n' +
                              'MESSAGE:\n' + (message || 'No additional message') + '\n\n' +
                              'Order placed on: ' + new Date().toLocaleString();
                    var mailtoLink = 'mailto:girmatensae18@gmail.com' +
                                     '?subject=' + encodeURIComponent(subject) +
                                     '&body=' + encodeURIComponent(body);
                    window.location.href = mailtoLink;
                    if (submitBtn) {
                        submitBtn.innerHTML = originalText;
                        submitBtn.disabled = false;
                    }
                }

                if (typeof emailjs !== 'undefined' && typeof emailjs.send === 'function') {
                    // Use your EmailJS service ID; template ID kept as-is unless you provide a new one
                    emailjs.send('service_3cpun26', 'template_3bwpe6g', templateParams)
                        .then(function(response) {
                            console.log('EmailJS send SUCCESS', response);
                            form.reset();
                            if (elName) elName.textContent = getUrlParameter('product') || 'Product Name';
                            if (elPrice) elPrice.textContent = getUrlParameter('price') || '$0.00';
                            
                            // Ask user if they want to continue shopping
                            if (confirm('Order sent successfully! We will contact you soon.\n\nContinue shopping?')) {
                                // User clicked OK (Yes) - go back to previous page
                                window.history.back();
                            } else {
                                // User clicked Cancel (No) - go to homepage
                                window.location.href = 'index.html';
                            }
                        }, function(error) {
                            console.error('EmailJS send FAILED - Details:', error);
                            console.log('Service ID: service_3cpun26');
                            console.log('Template ID: template_ahaduhabesha');
                            console.log('Template Params:', templateParams);
                            alert('Unable to send order automatically. Please check your EmailJS configuration in the dashboard.\n\nError: ' + (error.text || error.message || 'Unknown error'));
                            if (submitBtn) {
                                submitBtn.innerHTML = originalText;
                                submitBtn.disabled = false;
                            }
                        })
                        .finally(function() {
                            if (submitBtn) {
                                submitBtn.innerHTML = originalText;
                                submitBtn.disabled = false;
                            }
                        });
                } else {
                    // EmailJS not available
                    fallbackToMailto();
                }
            });
        });
    