import React, { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";

import Input from "../../shared/components/FormElements/Input";
import Card from "../../shared/components/UIElements/Card";
import Button from "../../shared/components/FormElements/Button";
import ErrorModal from "../../shared/components/UIElements/ErrorModal";
import LoadingSpinner from "../../shared/components/UIElements/LoadingSpinner";
import {
  VALIDATOR_REQUIRE,
  VALIDATOR_MINLENGTH,
} from "../../shared/util/validators";
import { useForm } from "../../shared/hooks/form-hook";
import { useHttpClient } from "../../shared/hooks/http-hook";
import { AuthContext } from "../../shared/context/auth-context";

const UpdateEntry = () => {
  console.log("UpdateEntry component rendered");

  const auth = useContext(AuthContext);
  const { isLoading, error, sendRequest, clearError } = useHttpClient();
  const [loadedEntry, setLoadedEntry] = useState();
  const navigate = useNavigate();
  const entryId = useParams().entryId; // make sure your Route is /journal/:entryId

  const [formState, inputHandler, setFormData] = useForm(
    {
      headline: {
        value: "",
        isValid: false,
      },
      journalText: {
        value: "",
        isValid: false,
      },
    },
    false
  );

  // ===== Fetch entry for editing =====
  useEffect(() => {
    const fetchEntry = async () => {
      console.log("=== FETCH ENTRY FOR UPDATE (Frontend) ===");
      console.log("Entry ID from params:", entryId);

      try {
        const responseData = await sendRequest(
          `http://localhost:5005/api/journal/${entryId}`
        );

        console.log("Loaded entry raw responseData:", responseData);

        // SAFETY CHECK: do not touch .entry if responseData is undefined or shaped differently
        if (!responseData || !responseData.entry) {
          console.error(
            "Response does not contain an 'entry' field. Full responseData:",
            responseData
          );
          return;
        }

        const entry = responseData.entry;
        console.log("Loaded entry data:", entry);

        setLoadedEntry(entry);

        setFormData(
          {
            headline: {
              value: entry.headline,
              isValid: true,
            },
            journalText: {
              value: entry.journalText,
              isValid: true,
            },
          },
          true
        );
      } catch (err) {
        console.error("❌ Error fetching entry for update:", err);
      }
    };

    fetchEntry();
  }, [sendRequest, entryId, setFormData]);

  // ===== Submit updated entry =====
  const entryUpdateSubmitHandler = async (event) => {
    event.preventDefault();

    console.log("=== UPDATE ENTRY SUBMIT (Frontend) ===");
    console.log("Submitting update…");
    console.log("Entry ID:", entryId);
    console.log("Form state inputs:", formState.inputs);
    console.log("Headline value:", formState.inputs.headline.value);
    console.log("Journal text value:", formState.inputs.journalText.value);
    console.log("isLoading before request:", isLoading);

    try {
      const url = `http://localhost:5005/api/journal/${entryId}`;
      const payload = {
        headline: formState.inputs.headline.value,
        journalText: formState.inputs.journalText.value,
      };

      console.log("Sending PATCH request to:", url);
      console.log("Update request payload:", payload);

      const responseData = await sendRequest(
        url,
        "PATCH",
        JSON.stringify(payload),
        {
          "Content-Type": "application/json",
        }
      );

      console.log("Response received:", responseData);
      console.log(
        "setIsLoading should be triggered inside useHttpClient after this await"
      );
      console.log("isLoading (immediately after await):", isLoading);

      const targetPath = `/${auth.userId}/journal`;
      console.log("Navigating to:", targetPath);
      navigate(targetPath);
      console.log("Navigation triggered");
    } catch (err) {
      console.error("❌ Update failed with error:", err);
      console.log(
        "isLoading in catch block (should be false after error):",
        isLoading
      );
    }
  };

  // ===== Render logic =====
  if (isLoading && !loadedEntry) {
    return (
      <div className="center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!loadedEntry && !error) {
    return (
      <div className="center">
        <Card>
          <h2>Could not find entry!</h2>
        </Card>
      </div>
    );
  }

  return (
    <React.Fragment>
      <ErrorModal error={error} onClear={clearError} />
      {!isLoading && loadedEntry && (
        <form className="place-form" onSubmit={entryUpdateSubmitHandler}>
          <Input
            id="headline"
            element="input"
            type="text"
            label="Headline"
            validators={[VALIDATOR_REQUIRE()]}
            errorText="Please enter a valid headline."
            onInput={inputHandler}
            initialValue={loadedEntry.headline}
            initialValid={true}
          />
          <Input
            id="journalText"
            element="textarea"
            label="Journal Text"
            validators={[VALIDATOR_MINLENGTH(5)]}
            errorText="Please enter a valid description (at least 5 characters)."
            onInput={inputHandler}
            initialValue={loadedEntry.journalText}
            initialValid={true}
          />
          <Button type="submit" disabled={!formState.isValid}>
            UPDATE ENTRY
          </Button>
        </form>
      )}
    </React.Fragment>
  );
};

export default UpdateEntry;
