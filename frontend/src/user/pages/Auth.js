import React, { useState, useContext } from "react";

import Card from "../../shared/components/UIElements/Card";
import Input from "../../shared/components/FormElements/Input";
import Button from "../../shared/components/FormElements/Button";
import ErrorModal from "../../shared/components/UIElements/ErrorModal";
import LoadingSpinner from "../../shared/components/UIElements/LoadingSpinner";
import {
  VALIDATOR_EMAIL,
  VALIDATOR_MINLENGTH,
  VALIDATOR_REQUIRE,
} from "../../shared/util/validators";
import { useForm } from "../../shared/hooks/form-hook";
import { useHttpClient } from "../../shared/hooks/http-hook";
import { AuthContext } from "../../shared/context/auth-context";
import "./Auth.css";

const Auth = () => {
  const auth = useContext(AuthContext);
  const [isLoginMode, setIsLoginMode] = useState(true);
  const { isLoading, error, sendRequest, clearError } = useHttpClient();

  const [formState, inputHandler, setFormData] = useForm(
    {
      email: {
        value: "",
        isValid: false,
      },
      password: {
        value: "",
        isValid: false,
      },
    },
    false
  );

  const switchModeHandler = () => {
    if (!isLoginMode) {
      // Switching from SIGNUP to LOGIN - remove signup fields
      setFormData(
        {
          ...formState.inputs,
          firstName: undefined,
          lastName: undefined,
          mobileNumber: undefined,
        },
        formState.inputs.email.isValid && formState.inputs.password.isValid
      );
    } else {
      // Switching from LOGIN to SIGNUP - add signup fields
      setFormData(
        {
          ...formState.inputs,
          firstName: {
            value: "",
            isValid: false,
          },
          lastName: {
            value: "",
            isValid: false,
          },
          mobileNumber: {
            value: "",
            isValid: false,
          },
        },
        false
      );
    }
    setIsLoginMode((prevMode) => !prevMode);
  };

  const authSubmitHandler = async (event) => {
    event.preventDefault();

    console.log("=== AUTH SUBMIT (Frontend) ===");
    console.log("Is login mode:", isLoginMode);
    console.log("Form state:", formState.inputs);

    if (isLoginMode) {
      // LOGIN
      try {
        console.log("Sending LOGIN request...");
        console.log("Login payload:", {
          email: formState.inputs.email.value,
          password: "***hidden***"
        });

        const responseData = await sendRequest(
          "http://localhost:5005/api/users/login",
          "POST",
          JSON.stringify({
            email: formState.inputs.email.value,
            password: formState.inputs.password.value,
          }),
          {
            "Content-Type": "application/json",
          }
        );

        console.log("Login response:", responseData);
        console.log("Logging in user with ID:", responseData.userId);
        
        auth.login(responseData.userId);
      } catch (err) {
        console.error("Login error:", err);
      }
    } else {
      // SIGNUP
      try {
        console.log("Sending SIGNUP request...");
        console.log("Signup payload:", {
          firstName: formState.inputs.firstName.value,
          lastName: formState.inputs.lastName.value,
          email: formState.inputs.email.value,
          mobileNumber: formState.inputs.mobileNumber.value,
          password: "***hidden***"
        });

        const responseData = await sendRequest(
          "http://localhost:5005/api/users/signup",
          "POST",
          JSON.stringify({
            firstName: formState.inputs.firstName.value,
            lastName: formState.inputs.lastName.value,
            email: formState.inputs.email.value,
            password: formState.inputs.password.value,
            mobileNumber: formState.inputs.mobileNumber.value,
          }),
          {
            "Content-Type": "application/json",
          }
        );

        console.log("Signup response:", responseData);
        console.log("Logging in new user with ID:", responseData.userId);
        
        auth.login(responseData.userId);
      } catch (err) {
        console.error("Signup error:", err);
      }
    }
  };

  return (
    <div className="auth-page">
      <ErrorModal error={error} onClear={clearError} />
      <Card className="authentication">
        {isLoading && <LoadingSpinner asOverlay />}
        <h2>Login Required</h2>
        <hr />
        <form onSubmit={authSubmitHandler}>
          {!isLoginMode && (
            <>
              <Input
                element="input"
                id="firstName"
                type="text"
                label="First Name"
                validators={[VALIDATOR_REQUIRE()]}
                errorText="Please enter your first name."
                onInput={inputHandler}
              />
              <Input
                element="input"
                id="lastName"
                type="text"
                label="Last Name"
                validators={[VALIDATOR_REQUIRE()]}
                errorText="Please enter your last name."
                onInput={inputHandler}
              />
              <Input
                element="input"
                id="mobileNumber"
                type="tel"
                label="Mobile Number"
                validators={[VALIDATOR_REQUIRE()]}
                errorText="Please enter your mobile number."
                onInput={inputHandler}
              />
            </>
          )}
          <Input
            element="input"
            id="email"
            type="email"
            label="E-Mail"
            validators={[VALIDATOR_EMAIL()]}
            errorText="Please enter a valid email address."
            onInput={inputHandler}
          />
          <Input
            element="input"
            id="password"
            type="password"
            label="Password"
            validators={[VALIDATOR_MINLENGTH(6)]}
            errorText="Please enter a valid password, at least 6 characters."
            onInput={inputHandler}
          />
          <Button type="submit" disabled={!formState.isValid}>
            {isLoginMode ? "LOGIN" : "SIGNUP"}
          </Button>
        </form>
        <Button inverse onClick={switchModeHandler}>
          SWITCH TO {isLoginMode ? "SIGNUP" : "LOGIN"}
        </Button>
      </Card>
    </div>
  );
};

export default Auth;