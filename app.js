const app = new Vue({
    el: "#app",

    data: {
        lessons: [],
        cart: [],
        showCart: false,
        sortBy: "subject",
        sortOrder: "asc",
        customerName: "",
        customerPhone: "",
        nameError: "",
        phoneError: "",
        orderMessage: ""
    },

    // Load lessons from MongoDB when the website opens
    created: function () {
        fetch('https://m01041660-brightschoolhour.onrender.com/api/lessons')
            .then(response => response.json())
            .then(data => {
                this.lessons = data;
            })
            .catch(error => {
                console.error('Error loading lessons:', error);
            });
    },  
    
    computed: {
        sortedLessons: function () {
            const sorted = this.lessons.slice();

            sorted.sort((a, b) => {
                let first = a[this.sortBy];
                let second = b[this.sortBy];

                if (typeof first === "string") {
                    first = first.toLowerCase();
                    second = second.toLowerCase();
                }

                if (first < second) return -1;
                if (first > second) return 1;
                return 0;
            });

            if (this.sortOrder === "desc") {
                sorted.reverse();
            }

            return sorted;
        },

        cartCount: function () {
            return this.cart.reduce(function (total, item) {
                return total + item.quantity;
            }, 0);
        },

        cartTotal: function () {
            return this.cart.reduce(function (total, item) {
                return total + item.price * item.quantity;
            }, 0);
        },

        checkoutValid: function () {
            return (
                this.cart.length > 0 &&
                /^[A-Za-z ]+$/.test(this.customerName.trim()) &&
                /^[0-9]+$/.test(this.customerPhone.trim())
            );
        }
    },

    methods: {
        addToCart: function (lesson) {
            if (lesson.spaces <= 0) {
                return;
            }

            const cartItem = this.cart.find(function (item) {
                return item.id === lesson.id;
            });

            if (cartItem) {
                cartItem.quantity++;
            } else {
                this.cart.push({
                    id: lesson.id,
                    subject: lesson.subject,
                    location: lesson.location,
                    price: lesson.price,
                    quantity: 1
                });
            }

            lesson.spaces--;
            this.orderMessage = "";
        },

        removeFromCart: function (item) {
            const lesson = this.lessons.find(function (lesson) {
                return lesson.id === item.id;
            });

            if (lesson) {
                lesson.spaces++;
            }

            if (item.quantity > 1) {
                item.quantity--;
            } else {
                const index = this.cart.findIndex(function (cartItem) {
                    return cartItem.id === item.id;
                });

                if (index !== -1) {
                    this.cart.splice(index, 1);
                }
            }

            this.orderMessage = "";
        },

        toggleCart: function () {
            this.showCart = !this.showCart;
            this.orderMessage = "";
        },

        validateName: function () {
            if (!this.customerName.trim()) {
                this.nameError = "Please enter your full name.";
            } else if (!/^[A-Za-z ]+$/.test(this.customerName.trim())) {
                this.nameError = "Use letters and spaces only.";
            } else {
                this.nameError = "";
            }
        },

        validatePhone: function () {
            if (!this.customerPhone.trim()) {
                this.phoneError = "Please enter your phone number.";
            } else if (!/^[0-9]+$/.test(this.customerPhone.trim())) {
                this.phoneError = "Use digits only.";
            } else {
                this.phoneError = "";
            }
        },

        
        checkout: async function () {
            this.validateName();
            this.validatePhone();

            if (!this.checkoutValid) {
                return;
            }

            try {
                const response = await fetch('https://m01041660-brightschoolhour.onrender.com/api/orders', {
                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json'
                    },

                    body: JSON.stringify({
                        customerName: this.customerName.trim(),
                        customerPhone: this.customerPhone.trim(),
                        items: this.cart.map(function (item) {
                            return {
                                id: item.id,
                                subject: item.subject,
                                location: item.location,
                                price: item.price,
                                quantity: item.quantity
                            };
                        }),
                        total: this.cartTotal
                    })
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || 'Order could not be saved.');
                }

                this.orderMessage =
                    "Thank you, " + this.customerName.trim() +
                    "! Your order has been submitted successfully.";

                this.cart.forEach((item) => {
                    const lesson = this.lessons.find(function (lesson) {
                        return lesson.id === item.id;
                    });

                    if (lesson) {
                        lesson.spaces += item.quantity;
                    }
                });

                this.cart = [];
                this.customerName = "";
                this.customerPhone = "";
                this.nameError = "";
                this.phoneError = "";

            } catch (error) {
                console.error('Checkout error:', error);

                this.orderMessage =
                    "Sorry, your order could not be submitted. Please try again.";
            }
        }

}});
