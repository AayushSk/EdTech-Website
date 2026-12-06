import { toast } from "react-hot-toast";
import { studentEndpoints } from "./apis";
import { apiConnector } from "./apiconnector";
import rzpLogo from "../assets/Logo/rzp_logo.png"
import { setPaymentLoading } from "../slices/courseSlice";
import { removePurchasedCourses, resetCart } from "../slices/cartSlice";
import { ENV } from "../config/env";


const { COURSE_PAYMENT_API, COURSE_VERIFY_API, SEND_PAYMENT_SUCCESS_EMAIL_API } = studentEndpoints;

function loadScript(src) {
    return new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = src;

        script.onload = () => {
            resolve(true);
        }
        script.onerror = () => {
            resolve(false);
        }
        document.body.appendChild(script);
    })
}


export async function buyCourse(
    courses,
    userDetails,
    navigate,
    dispatch,
    { clearCartAfterPurchase = true } = {}
) {
    const toastId = toast.loading("Loading...");
    try {
        //load the script
        const res = await loadScript("https://checkout.razorpay.com/v1/checkout.js");

        if (!res) {
            toast.error("RazorPay SDK failed to load");
            return;
        }

        //initiate the order
        const orderResponse = await apiConnector("POST", COURSE_PAYMENT_API,
            { courses })

        const order = orderResponse.data;
        if (!order?.success || !order.orderId || order.amount == null || !order.currency) {
            throw new Error(order?.message || "Could not create the payment order.");
        }
        console.log("PRINTING orderResponse", orderResponse);
        //options
        const options = {
            key: ENV.RAZORPAY_KEY,
            currency: order.currency,
            amount: `${order.amount}`,
            order_id: order.orderId,
            name: "StudyNotion",
            description: "Thank You for Purchasing the Course",
            image: rzpLogo,
            prefill: {
                name: `${userDetails.firstName}`,
                email: userDetails.email
            },
            handler: function (response) {
                //send successful wala mail
                sendPaymentSuccessEmail(response, order.amount);
                //verifyPayment
                verifyPayment(
                    { ...response, courses },
                    navigate,
                    dispatch,
                    clearCartAfterPurchase
                );
            }
        }
        //miss hogya tha 
        const paymentObject = new window.Razorpay(options);
        paymentObject.open();
        paymentObject.on("payment.failed", function (response) {
            toast.error("oops, payment failed");
            console.log(response.error);
        })

    }
    catch (error) {
        console.log("PAYMENT API ERROR.....", error);
        toast.error("Could not make Payment");
    }
    toast.dismiss(toastId);
}

async function sendPaymentSuccessEmail(response, amount) {
    try {
        await apiConnector("POST", SEND_PAYMENT_SUCCESS_EMAIL_API, {
            orderId: response.razorpay_order_id,
            paymentId: response.razorpay_payment_id,
            amount,
        })
    }
    catch (error) {
        console.log("PAYMENT SUCCESS EMAIL ERROR....", error);
    }
}

//verify payment
async function verifyPayment(
    bodyData,
    navigate,
    dispatch,
    clearCartAfterPurchase = true
) {
    const toastId = toast.loading("Verifying Payment....");
    dispatch(setPaymentLoading(true));
    try {
        const response = await apiConnector("POST", COURSE_VERIFY_API, bodyData)

        if (!response.data.success) {
            throw new Error(response.data.message);
        }
        toast.success("Payment successful. You are enrolled in the course.");
        navigate("/dashboard/enrolled-courses");
        if (clearCartAfterPurchase) {
            dispatch(resetCart());
        } else {
            dispatch(removePurchasedCourses(bodyData.courses));
        }
    }
    catch (error) {
        console.log("PAYMENT VERIFY ERROR....", error);
        toast.error("Could not verify Payment");
    }
    toast.dismiss(toastId);
    dispatch(setPaymentLoading(false));
}