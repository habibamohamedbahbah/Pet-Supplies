let cart = JSON.parse(localStorage.getItem('pawluxeCart')) || [];
let cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
let favorites = JSON.parse(localStorage.getItem('pawluxeFavorites')) || [];
let favoritesCount = favorites.length;

let productRatings = JSON.parse(localStorage.getItem('pawluxeRatings')) || {};

let siteSettings = JSON.parse(localStorage.getItem('pawluxeSettings')) || {
    discountEnabled: true,
    discountPercentage: 10,
    taxRate: 0,
    shippingFee: 0
};

document.addEventListener('DOMContentLoaded', function() {
    initCartSystem();
    updateCartCountDisplay();
    initSmoothScrolling();
    initRatingSystem();
    initFavoritesButtons();
    loadSiteSettings();
});

function initCartSystem() {
    const cartIcon = document.querySelector('.cart-icon');
    
    if (!cartIcon) return;
    
    const cartCountBadge = document.createElement('span');
    cartCountBadge.className = 'cart-count-badge';
    cartIcon.appendChild(cartCountBadge);
   
    updateCartCountDisplay();
    
    cartIcon.addEventListener('click', function(e) {
        e.preventDefault();
        showCartModal();
    });
    
    const favoriteIcon = document.querySelector('.favorite-icon');
    if (favoriteIcon) {
        const favoriteCountBadge = document.createElement('span');
        favoriteCountBadge.className = 'favorite-count-badge';
        favoriteIcon.appendChild(favoriteCountBadge);
        updateFavoritesCountDisplay();
        
        favoriteIcon.addEventListener('click', function(e) {
            e.preventDefault();
            showFavoritesModal();
        });
    }
    
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            addProductToCart(this);
        });
    });
    
    document.querySelectorAll('.shop-now-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            addPromoProductsToCart();
        });
    });
}

function addProductToCart(button) {
    const productItem = button.closest('.product-item');
    if (!productItem) return;
    
    const productName = productItem.querySelector('.product-name').textContent;
    const productPrice = parseFloat(productItem.querySelector('.price').textContent.replace('$', ''));
    const productImage = productItem.querySelector('.product-image img').src;
    
    addToCart({
        name: productName,
        price: productPrice,
        image: productImage,
        quantity: 1
    });
    
    showAddToCartEffect(button);
}

function addPromoProductsToCart() {
    const products = [
        {
            name: "Premium Dog Food - Special Offer",
            price: 24.99,
            image: "https://themes.zluck.in/html/pawluxe/sources/img/dogs.png",
            quantity: 1
        },
        {
            name: "Dog Treats Pack",
            price: 12.99,
            image: "https://themes.zluck.in/html/pawluxe/sources/img/dogs.png",
            quantity: 1
        }
    ];
    
    products.forEach(product => {
        addToCart(product);
    });
    
    showNotification("Special offer products added to cart!", 'success');
}

function addToCart(product) {
    const existingItem = cart.find(item => item.name === product.name);
    
    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push(product);
    }
    
    saveCartToStorage();
    updateCartCountDisplay();
    showNotification(`${product.name} added to cart!`, 'success');
}

function saveCartToStorage() {
    localStorage.setItem('pawluxeCart', JSON.stringify(cart));
}

function updateCartCountDisplay() {
    cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const badge = document.querySelector('.cart-count-badge');
    
    if (badge) {
        badge.textContent = cartCount;
        badge.style.display = cartCount > 0 ? 'flex' : 'none';
    }
}

function showCartModal() {
    const discountEnabled = siteSettings.discountEnabled;
    const discountPercentage = siteSettings.discountPercentage;
    const taxRate = siteSettings.taxRate;
    const shippingFee = siteSettings.shippingFee;
    
    const modalHTML = `
        <div class="cart-modal-overlay">
            <div class="cart-modal">
                <div class="cart-header">
                    <h3><i class="bi bi-cart3"></i> Your Shopping Cart (${cartCount} items)</h3>
                    <button class="close-cart">&times;</button>
                </div>
                
                <div class="cart-items">
                    ${cart.length === 0 ? 
                        '<div class="empty-cart-message">\
                            <i class="bi bi-cart-x"></i>\
                            <p>Your cart is empty</p>\
                            <p class="empty-cart-sub">Add some products to get started!</p>\
                        </div>' : 
                        cart.map((item, index) => `
                            <div class="cart-item" data-index="${index}">
                                <div class="cart-item-image">
                                    <img src="${item.image}" alt="${item.name}">
                                </div>
                                <div class="cart-item-details">
                                    <h4 class="cart-item-name">${item.name}</h4>
                                    <p class="cart-item-price">$${item.price.toFixed(2)} each</p>
                                    ${productRatings[item.name] ? `
                                        <div class="cart-item-rating">
                                            ${getStarRatingHTML(productRatings[item.name])}
                                            <span class="rating-score">${productRatings[item.name]}/5</span>
                                        </div>
                                    ` : ''}
                                    <div class="cart-item-quantity-controls">
                                        <button class="quantity-btn decrease-qty" data-name="${item.name}">
                                            <i class="bi bi-dash"></i>
                                        </button>
                                        <span class="quantity-display">${item.quantity}</span>
                                        <button class="quantity-btn increase-qty" data-name="${item.name}">
                                            <i class="bi bi-plus"></i>
                                        </button>
                                    </div>
                                </div>
                                <div class="cart-item-total">
                                    <p class="item-total-price">$${(item.price * item.quantity).toFixed(2)}</p>
                                    <button class="remove-item-btn" data-name="${item.name}" title="Remove item">
                                        <i class="bi bi-trash"></i>
                                    </button>
                                </div>
                            </div>
                        `).join('')
                    }
                </div>
                
                ${cart.length > 0 ? `
                    <div class="cart-summary">
                        <div class="cart-summary-row">
                            <span>Subtotal</span>
                            <span>$${calculateSubtotal().toFixed(2)}</span>
                        </div>
                        ${discountEnabled ? `
                            <div class="cart-summary-row">
                                <span>Discount (${discountPercentage}%)</span>
                                <span class="discount">-$${calculateDiscount().toFixed(2)}</span>
                            </div>
                        ` : ''}
                        ${taxRate > 0 ? `
                            <div class="cart-summary-row">
                                <span>Tax (${taxRate}%)</span>
                                <span>$${calculateTax().toFixed(2)}</span>
                            </div>
                        ` : ''}
                        ${shippingFee > 0 ? `
                            <div class="cart-summary-row">
                                <span>Shipping</span>
                                <span>$${shippingFee.toFixed(2)}</span>
                            </div>
                        ` : ''}
                        <div class="cart-summary-row total">
                            <span>Total</span>
                            <span class="total-price">$${calculateTotal().toFixed(2)}</span>
                        </div>
                        
                        <div class="cart-settings">
                            <div class="discount-toggle">
                                <label>
                                    <input type="checkbox" id="toggleDiscount" ${discountEnabled ? 'checked' : ''}>
                                    Apply ${discountPercentage}% Discount
                                </label>
                            </div>
                        </div>
                        
                        <div class="cart-actions">
                            <button class="continue-shopping-btn" onclick="closeCartModal()">
                                <i class="bi bi-arrow-left"></i> Continue Shopping
                            </button>
                            <button class="checkout-btn">
                                <i class="bi bi-credit-card"></i> Checkout Now
                            </button>
                        </div>
                    </div>
                ` : `
                    <div class="cart-empty-actions">
                        <button class="continue-shopping-btn" onclick="closeCartModal()">
                            <i class="bi bi-arrow-left"></i> Continue Shopping
                        </button>
                    </div>
                `}
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    setupCartModalEvents();
}

function setupCartModalEvents() {
    const closeBtn = document.querySelector('.close-cart');
    if (closeBtn) {
        closeBtn.addEventListener('click', closeCartModal);
    }

    const overlay = document.querySelector('.cart-modal-overlay');
    if (overlay) {
        overlay.addEventListener('click', function(e) {
            if (e.target === this) closeCartModal();
        });
    }
    
    document.querySelectorAll('.increase-qty').forEach(btn => {
        btn.addEventListener('click', function() {
            updateCartItem(this.dataset.name, 1);
        });
    });
    
    document.querySelectorAll('.decrease-qty').forEach(btn => {
        btn.addEventListener('click', function() {
            updateCartItem(this.dataset.name, -1);
        });
    });
    
    document.querySelectorAll('.remove-item-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            removeCartItem(this.dataset.name);
        });
    });
    
    const checkoutBtn = document.querySelector('.checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', processCheckout);
    }
    
    const discountToggle = document.querySelector('#toggleDiscount');
    if (discountToggle) {
        discountToggle.addEventListener('change', function() {
            siteSettings.discountEnabled = this.checked;
            localStorage.setItem('pawluxeSettings', JSON.stringify(siteSettings));
            refreshCartModal();
        });
    }
}

function calculateSubtotal() {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

function calculateDiscount() {
    const subtotal = calculateSubtotal();
    return subtotal * (siteSettings.discountPercentage / 100);
}

function calculateTax() {
    const subtotal = calculateSubtotal();
    const discount = siteSettings.discountEnabled ? calculateDiscount() : 0;
    return (subtotal - discount) * (siteSettings.taxRate / 100);
}

function calculateShipping() {
    return siteSettings.shippingFee;
}

function calculateTotal() {
    const subtotal = calculateSubtotal();
    const discount = siteSettings.discountEnabled ? calculateDiscount() : 0;
    const tax = calculateTax();
    const shipping = calculateShipping();
    
    return subtotal - discount + tax + shipping;
}

function updateCartItem(productName, change) {
    const item = cart.find(item => item.name === productName);
    
    if (item) {
        item.quantity += change;
        
        if (item.quantity <= 0) {
            cart = cart.filter(item => item.name !== productName);
            showNotification(`${productName} removed from cart`, 'info');
        } else {
            showNotification(`${productName} quantity updated to ${item.quantity}`, 'info');
        }
        
        saveCartToStorage();
        updateCartCountDisplay();
        refreshCartModal();
    }
}

function removeCartItem(productName) {
    const item = cart.find(item => item.name === productName);
    
    if (item) {
        cart = cart.filter(item => item.name !== productName);
        saveCartToStorage();
        updateCartCountDisplay();
        showNotification(`${productName} removed from cart`, 'info');
        refreshCartModal();
    }
}

function refreshCartModal() {
    closeCartModal();
    
    setTimeout(() => {
        if (cart.length === 0) {
            closeCartModal();
            showNotification("Your cart is now empty", 'info');
        } else {
            showCartModal();
        }
    }, 100);
}

function closeCartModal() {
    const modal = document.querySelector('.cart-modal-overlay');
    if (modal) modal.remove();
}

function processCheckout() {
    if (cart.length === 0) {
        showNotification("Your cart is empty!", 'error');
        return;
    }
    
    const totalAmount = calculateTotal();
    
    const checkoutModalHTML = `
        <div class="checkout-modal-overlay">
            <div class="checkout-modal">
                <div class="checkout-header">
                    <h3><i class="bi bi-credit-card"></i> Order Confirmation</h3>
                    <button class="close-checkout">&times;</button>
                </div>
                
                <div class="checkout-content">
                    <div class="order-success">
                        <i class="bi bi-check-circle"></i>
                        <h4>Order Successful!</h4>
                        <p>Thank you for your purchase of $${totalAmount.toFixed(2)}</p>
                        <p>Order will be processed shortly.</p>
                    </div>
                    
                    <div class="checkout-actions">
                        <button class="continue-btn" onclick="completeCheckout()">
                            Continue Shopping
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', checkoutModalHTML);
    
    document.querySelector('.close-checkout').addEventListener('click', function() {
        document.querySelector('.checkout-modal-overlay').remove();
    });
    
    document.querySelector('.checkout-modal-overlay').addEventListener('click', function(e) {
        if (e.target === this) this.remove();
    });
}

function completeCheckout() {
    cart = [];
    saveCartToStorage();
    updateCartCountDisplay();
    
    document.querySelector('.checkout-modal-overlay')?.remove();
    closeCartModal();
    
    showNotification("Order completed successfully! Thank you for your purchase.", 'success');
}

function initRatingSystem() {
    loadRatings();
    
    document.querySelectorAll('.rating').forEach(ratingContainer => {
        const stars = ratingContainer.querySelectorAll('i');
        const productItem = ratingContainer.closest('.product-item');
        const productName = productItem.querySelector('.product-name').textContent;
        
        if (productRatings[productName]) {
            setRatingStars(ratingContainer, productRatings[productName]);
        }
        
        stars.forEach((star, index) => {
            star.style.cursor = 'pointer';
            star.dataset.value = index + 1;
            
            star.addEventListener('click', function() {
                const rating = parseInt(this.dataset.value);
                rateProduct(productName, rating);
                setRatingStars(ratingContainer, rating);
                showRatingMessage(productName, rating);
            });
            
            star.addEventListener('mouseenter', function() {
                highlightStars(stars, index);
            });
            
            star.addEventListener('mouseleave', function() {
                const currentRating = productRatings[productName] || 0;
                highlightStars(stars, currentRating - 1);
            });
        });
    });
}

function loadRatings() {
    const savedRatings = localStorage.getItem('pawluxeRatings');
    if (savedRatings) {
        productRatings = JSON.parse(savedRatings);
    }
}

function saveRatings() {
    localStorage.setItem('pawluxeRatings', JSON.stringify(productRatings));
}

function rateProduct(productName, rating) {
    productRatings[productName] = rating;
    saveRatings();
}

function setRatingStars(ratingContainer, rating) {
    const stars = ratingContainer.querySelectorAll('i');
    
    stars.forEach((star, index) => {
        star.classList.remove('bi-star-fill', 'bi-star-half', 'bi-star');
        
        if (index < Math.floor(rating)) {
            star.classList.add('bi-star-fill');
        } else if (index < rating) {
            star.classList.add('bi-star-half');
        } else {
            star.classList.add('bi-star');
        }
    });
}

function highlightStars(stars, hoverIndex) {
    stars.forEach((star, index) => {
        star.classList.remove('bi-star-fill', 'bi-star-half', 'bi-star');
        
        if (index <= hoverIndex) {
            star.classList.add('bi-star-fill');
        } else {
            star.classList.add('bi-star');
        }
    });
}

function showRatingMessage(productName, rating) {
    const messages = [
        "Thanks for your feedback!",
        `You rated "${productName}" ${rating} star${rating > 1 ? 's' : ''}`,
        "Rating saved successfully!",
        "Your opinion matters to us!"
    ];
    
    const randomMessage = messages[Math.floor(Math.random() * messages.length)];
    showNotification(randomMessage, 'info');
}

function getStarRatingHTML(rating) {
    let starsHTML = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= Math.floor(rating)) {
            starsHTML += '<i class="bi bi-star-fill"></i>';
        } else if (i - 0.5 === rating) {
            starsHTML += '<i class="bi bi-star-half"></i>';
        } else {
            starsHTML += '<i class="bi bi-star"></i>';
        }
    }
    return starsHTML;
}

function initFavoritesButtons() {
    document.querySelectorAll('.favorite-btn').forEach(btn => {
        const productItem = btn.closest('.product-item');
        const productName = productItem.querySelector('.product-name').textContent;
        
        if (favorites.includes(productName)) {
            btn.classList.add('active');
            btn.querySelector('i').classList.remove('bi-heart');
            btn.querySelector('i').classList.add('bi-heart-fill');
        }
        
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            toggleFavorite(productItem, this);
        });
    });
}

function toggleFavorite(productItem, button) {
    const productName = productItem.querySelector('.product-name').textContent;
    
    if (favorites.includes(productName)) {
        favorites = favorites.filter(item => item !== productName);
        button.classList.remove('active');
        button.querySelector('i').classList.remove('bi-heart-fill');
        button.querySelector('i').classList.add('bi-heart');
        showNotification(`${productName} removed from favorites`, 'info');
    } else {
        favorites.push(productName);
        button.classList.add('active');
        button.classList.add('animate');
        button.querySelector('i').classList.remove('bi-heart');
        button.querySelector('i').classList.add('bi-heart-fill');
        showNotification(`${productName} added to favorites`, 'success');
        
        setTimeout(() => {
            button.classList.remove('animate');
        }, 600);
    }
    
    updateFavoritesCountDisplay();
    saveFavoritesToStorage();
}

function updateFavoritesCountDisplay() {
    favoritesCount = favorites.length;
    const badge = document.querySelector('.favorite-count-badge');
    
    if (badge) {
        badge.textContent = favoritesCount;
        badge.style.display = favoritesCount > 0 ? 'flex' : 'none';
    }
}

function saveFavoritesToStorage() {
    localStorage.setItem('pawluxeFavorites', JSON.stringify(favorites));
}

function showFavoritesModal() {
    const modalHTML = `
        <div class="favorites-modal-overlay">
            <div class="favorites-modal">
                <div class="favorites-header">
                    <h3><i class="bi bi-heart-fill"></i> My Favorites (${favoritesCount} items)</h3>
                    <button class="close-favorites">&times;</button>
                </div>
                
                <div class="favorites-content">
                    ${favoritesCount === 0 ? 
                        '<div class="empty-favorites">\
                            <i class="bi bi-heart"></i>\
                            <p>Your favorites list is empty</p>\
                            <p>Add some products to your favorites!</p>\
                        </div>' : 
                        getFavoritesItemsHTML()
                    }
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    setupFavoritesModalEvents();
}

function getFavoritesItemsHTML() {
    let html = '';
    
    document.querySelectorAll('.product-item').forEach(productItem => {
        const productName = productItem.querySelector('.product-name').textContent;
        
        if (favorites.includes(productName)) {
            const productImage = productItem.querySelector('.product-image img').src;
            const productPrice = parseFloat(productItem.querySelector('.price').textContent.replace('$', ''));
            
            html += `
                <div class="favorite-item" data-name="${productName}">
                    <img src="${productImage}" alt="${productName}">
                    <div class="favorite-item-details">
                        <h4>${productName}</h4>
                        <p>$${productPrice.toFixed(2)}</p>
                        <button class="add-to-cart-btn-small" data-name="${productName}">
                            <i class="bi bi-cart-plus"></i> Add to Cart
                        </button>
                    </div>
                    <button class="remove-favorite-btn" data-name="${productName}" title="Remove from favorites">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            `;
        }
    });
    
    return html;
}

function setupFavoritesModalEvents() {
    const closeBtn = document.querySelector('.close-favorites');
    if (closeBtn) {
        closeBtn.addEventListener('click', closeFavoritesModal);
    }
    
    const overlay = document.querySelector('.favorites-modal-overlay');
    if (overlay) {
        overlay.addEventListener('click', function(e) {
            if (e.target === this) closeFavoritesModal();
        });
    }
    
    document.querySelectorAll('.remove-favorite-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const productName = this.dataset.name;
            removeFromFavorites(productName);
        });
    });
    
    document.querySelectorAll('.add-to-cart-btn-small').forEach(btn => {
        btn.addEventListener('click', function() {
            const productName = this.dataset.name;
            addFavoriteToCart(productName);
        });
    });
}

function addFavoriteToCart(productName) {
    let productFound = false;
    
    document.querySelectorAll('.product-item').forEach(productItem => {
        const currentProductName = productItem.querySelector('.product-name').textContent;
        
        if (currentProductName === productName) {
            const productPrice = parseFloat(productItem.querySelector('.price').textContent.replace('$', ''));
            const productImage = productItem.querySelector('.product-image img').src;
            
            addToCart({
                name: productName,
                price: productPrice,
                image: productImage,
                quantity: 1
            });
            
            productFound = true;
        }
    });
    
    if (productFound) {
        showNotification(`${productName} added to cart from favorites`, 'success');
    }
}

function removeFromFavorites(productName) {
    favorites = favorites.filter(item => item !== productName);
    saveFavoritesToStorage();
    updateFavoritesCountDisplay();
    
    document.querySelectorAll('.favorite-btn').forEach(btn => {
        const productItem = btn.closest('.product-item');
        const currentProductName = productItem.querySelector('.product-name').textContent;
        
        if (currentProductName === productName) {
            btn.classList.remove('active');
            btn.querySelector('i').classList.remove('bi-heart-fill');
            btn.querySelector('i').classList.add('bi-heart');
        }
    });
    
    showNotification(`${productName} removed from favorites`, 'info');
    refreshFavoritesModal();
}

function refreshFavoritesModal() {
    closeFavoritesModal();
    
    setTimeout(() => {
        if (favorites.length === 0) {
            closeFavoritesModal();
            showNotification("Your favorites list is now empty", 'info');
        } else {
            showFavoritesModal();
        }
    }, 100);
}

function closeFavoritesModal() {
    const modal = document.querySelector('.favorites-modal-overlay');
    if (modal) modal.remove();
}

function loadSiteSettings() {
    const savedSettings = localStorage.getItem('pawluxeSettings');
    if (savedSettings) {
        siteSettings = JSON.parse(savedSettings);
    }
}

function saveSiteSettings() {
    localStorage.setItem('pawluxeSettings', JSON.stringify(siteSettings));
}


function showAddToCartEffect(button) {
    const originalText = button.textContent;
    const originalBg = button.style.backgroundColor;
    
    button.textContent = '✓ Added!';
    button.style.backgroundColor = '#4CAF50';
    button.style.color = 'white';
    
    setTimeout(() => {
        button.textContent = originalText;
        button.style.backgroundColor = originalBg;
        button.style.color = '';
    }, 1500);
}

function showNotification(message, type = 'info') {
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button class="close-notification">&times;</button>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        closeNotification(notification);
    }, 3000);
    
    notification.querySelector('.close-notification').addEventListener('click', () => {
        closeNotification(notification);
    });
}

function closeNotification(notification) {
    notification.classList.remove('show');
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 300);
}

function initSmoothScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            
            if (href === '#') return;
            
            e.preventDefault();
            const targetElement = document.querySelector(href);
            
            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: 'smooth'
                });
            }
        });
    });
}

document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.product-image img').forEach(img => {
        img.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
        });
    });
});

function updateDiscountPercentage(percentage) {
    siteSettings.discountPercentage = percentage;
    saveSiteSettings();
    if (document.querySelector('.cart-modal-overlay')) {
        refreshCartModal();
    }
}

function updateTaxRate(rate) {
    siteSettings.taxRate = rate;
    saveSiteSettings();
    if (document.querySelector('.cart-modal-overlay')) {
        refreshCartModal();
    }
}

function updateShippingFee(fee) {
    siteSettings.shippingFee = fee;
    saveSiteSettings();
    if (document.querySelector('.cart-modal-overlay')) {
        refreshCartModal();
    }
}

function setDiscount(percentage) {
    updateDiscountPercentage(percentage);
    showNotification(`Discount set to ${percentage}%`, 'success');
}