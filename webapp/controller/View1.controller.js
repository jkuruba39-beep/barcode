sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/SelectDialog",
    "sap/m/StandardListItem",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ndc/BarcodeScanner",
  ],
  function (
    Controller,
    JSONModel,
    SelectDialog,
    StandardListItem,
    MessageToast,
    MessageBox,
    BarcodeScanner
  ) {
    "use strict";

    return Controller.extend("barcode.controller.View1", {
      onInit: function () {

        // Set today's date
        var oToday = new Date();
        this.byId("idDocDate1").setDateValue(oToday);
        this.byId("idPostingDate1").setDateValue(oToday);
        this.byId("idDocDate2").setDateValue(oToday);
        this.byId("idPostingDate2").setDateValue(oToday);



        this.byId("idDocDate").setDateValue(oToday);
        this.byId("idPostingDate").setDateValue(oToday);


        this._sSelectedAction = "";

        // Main JSON Model
        var oModel = new JSONModel({
          ReceiptMaterials: [],
          IssueMaterials: [],
          TransferMaterials: []
        });

        this.getView().setModel(oModel);

        // UI Model
        var oUIModel = new JSONModel({
          showPO: false,
          showReceiptPanel: false,
          showIssuePanel: false,
          showTransferPanel: false,
          showMaterialDetails: true
        });

        this.getView().setModel(oUIModel, "ui");
      },

      _openValueHelp: function (sFragmentName, sDialogName) {
        if (!this[sDialogName]) {
          this[sDialogName] = sap.ui.xmlfragment(
            "barcode.fragments." + sFragmentName,
            this,
          );

          this.getView().addDependent(this[sDialogName]);
        }

        this[sDialogName].open();
      },

      _setSelectedValue: function (oEvent, sInputId) {
        var oItem = oEvent.getParameter("selectedItem");

        if (oItem) {
          this.byId(sInputId).setValue(oItem.getTitle());
        }
      },

      _closeDialog: function (sDialogName) {
        if (this[sDialogName]) {
          this[sDialogName].close();
        }
      },

      onActionVH: function () {
        this._openValueHelp("ActionVH", "_oActionDialog");
      },

      onActionConfirm: function (oEvent) {

        var sAction = oEvent.getParameter("selectedItem").getTitle();
        this.byId("idAction").setValue(sAction);

        var oUI = this.getView().getModel("ui");

        // Hide all panels first
        oUI.setProperty("/showReceiptPanel", false);
        oUI.setProperty("/showIssuePanel", false);
        oUI.setProperty("/showTransferPanel", false);

        if (sAction === "A07") {
          // Goods Receipt
          oUI.setProperty("/showReceiptPanel", true);

        } else if (sAction === "A08") {
          // Goods Issue
          oUI.setProperty("/showIssuePanel", true);

        } else if (sAction === "A09") {
          // Transfer Posting
          oUI.setProperty("/showTransferPanel", true);
        }

        this._checkPOVisibility();
      },

      onMovementTypeVH: function () {
        this._openValueHelp("MovementVH", "_oMovementDialog");
      },

      onMovementConfirm: function (oEvent) {
        var oSelectedItem = oEvent.getParameter("selectedItem");

        if (oSelectedItem) {
          var sMovement = oSelectedItem.getTitle();

          this.byId("idMovementType").setValue(sMovement);
        }

        this._checkPOVisibility();
      },
      _checkPOVisibility: function () {
        var sAction = this.byId("idAction").getValue();
        var sMovement = this.byId("idMovementType").getValue();

        var bShowPO = false;

        if (
          (sAction === "A07" && sMovement === "101") ||
          (sAction === "A09" && sMovement === "311")
        ) {
          bShowPO = true;
        }

        this.getView().getModel("ui").setProperty("/showPO", bShowPO);
      },

      onPlantVH: function () {
        this._openValueHelp("PlantVH", "_oPlantDialog");
      },

      onPlantConfirm: function (oEvent) {
        this._setSelectedValue(oEvent, "idPlant");
      },
      onStorageVH: function () {
        this._openValueHelp("StorageVH", "_oStorageDialog");
        var sPlant = this.byId("idPlant").getValue();

        if (!sPlant) {
          sap.m.MessageBox.show("Please select Plant first");
          return;
        }

        var aStorage = this.getView()
          .getModel("master")
          .getProperty("/StorageSet");

        var aFilteredStorage = aStorage.filter(function (oStorage) {
          return oStorage.Plant === sPlant;
        });

        var oStorageModel = new sap.ui.model.json.JSONModel(aFilteredStorage);

        this.getView().setModel(oStorageModel, "storage");

        if (!this._oStorageDialog) {
          this._oStorageDialog = sap.ui.xmlfragment(
            "barcode.fragments.StroageVH",
            this,
          );

          this.getView().addDependent(this._oStorageDialog);
        }

        this._oStorageDialog.open();
      },

      onStorageConfirm: function (oEvent) {
        this._setSelectedValue(oEvent, "idStorage");
      },
      onGLVH: function () {
        this._openValueHelp("GlAccountVH", "_oGlAccountDialog");
      },

      onGlAccountConfirm: function (oEvent) {
        this._setSelectedValue(oEvent, "idGL");
      },

      onGlAccountCancel: function () {
        this._closeDialog("_oGlAccountDialog");
      },

      onCostCenterVH: function () {
        this._openValueHelp("CostCenterVH", "_oCostCenterDialog");
      },

      onCostCenterConfirm: function (oEvent) {
        this._setSelectedValue(oEvent, "idCostCenter");
      },

      onCostCenterCancel: function () {
        this._closeDialog("_oCostCenterDialog");
      },

      onCloseSerial: function () {
        if (this._oSerialDialog) {
          this._oSerialDialog.close();
        }
      },
      onAddMaterial: function () {

        var oModel = this.getView().getModel();

        var aMaterials = oModel.getProperty("/ReceiptMaterials");

        var sMaterial = this.byId("idMaterial").getValue();

        // Check for duplicate Material
        for (var i = 0; i < aMaterials.length; i++) {

          if (aMaterials[i].Material === sMaterial) {
            sap.m.MessageBox.error("Material already exists.");
            return;
          }
        }

        var oMaterial = {
          Material: sMaterial,
          Quantity: this.byId("idQty").getValue(),
          Plant: this.byId("idPlant").getValue(),
          StorageLocation: this.byId("idStorage").getValue(),
          Text: this.byId("idText").getValue(),
          GLAccount: this.byId("idGL").getValue(),
          CostCenter: this.byId("idCostCenter").getValue(),
          SerialNumbers: []
        };

        aMaterials.push(oMaterial);

        oModel.setProperty("/ReceiptMaterials", aMaterials);

        oModel.refresh(true);

        sap.m.MessageToast.show("Material Added Successfully");

      }, onDeleteRow: function (oEvent) {

        var oItem = oEvent.getSource().getParent();
        var oTable = oItem.getParent();
        var oModel = this.getView().getModel();

        var sPath = "";

        switch (oTable.getId().split("--").pop()) {
          case "idMaterialTable":
            sPath = "/ReceiptMaterials";
            break;

          case "idMaterialTable2":
            sPath = "/TransferMaterials";
            break;

          case "idMaterialTable3":
            sPath = "/IssueMaterials";
            break;
        }

        var aData = oModel.getProperty(sPath);

        var iIndex = oTable.indexOfItem(oItem);

        aData.splice(iIndex, 1);

        oModel.setProperty(sPath, aData);

        sap.m.MessageToast.show("Material Deleted Successfully");
      },

      onScan: function () {

        BarcodeScanner.scan(

          function (oResult) {

            if (!oResult.cancelled) {
              this.byId("idMaterial").setValue(oResult.text);

              MessageToast.show("Scanned: " + oResult.text);
            }

          }.bind(this),

          function (oError) {
            MessageToast.show("Scan failed: " + oError);
          }

        );

      },
      onSerialnumber: function (oEvent) {
        var oContext = oEvent.getSource().getBindingContext();

        this._selectedPath = oContext.getPath();

        var oData = JSON.parse(JSON.stringify(oContext.getObject()));

        var oDialogModel = new sap.ui.model.json.JSONModel(oData);

        if (!this._oSerialDialog) {
          this._oSerialDialog = sap.ui.xmlfragment(
            "barcode.fragments.Serialnumber",
            this,
          );

          this.getView().addDependent(this._oSerialDialog);
        }

        this._oSerialDialog.setModel(oDialogModel, "dialog");

        this._oSerialDialog.open();
      },
      onCloseSerial: function () {
        this._oSerialDialog.close();
      },

      onAddSerial: function () {
        var oModel = this._oSerialDialog.getModel("dialog");

        var sSerial = sap.ui.getCore().byId("serialInput").getValue().trim();

        if (!sSerial) {
          sap.m.MessageToast.show("Please enter or scan Serial Number.");
          return;
        }

        var aSerials = oModel.getProperty("/SerialNumbers") || [];

        for (var i = 0; i < aSerials.length; i++) {
          if (aSerials[i].SerialNo === sSerial) {
            sap.m.MessageBox.error("Serial Number already exists.");

            sap.ui.getCore().byId("serialInput").setValue("");

            return;
          }
        }

        aSerials.push({
          SerialNo: sSerial,
        });

        oModel.setProperty("/SerialNumbers", aSerials);

        sap.ui.getCore().byId("serialInput").setValue("");

        sap.m.MessageToast.show("Serial Number Added Successfully");
      },
      onSaveSerial: function () {
        var oMainModel = this.getView().getModel();

        var oDialogModel = this._oSerialDialog.getModel("dialog");

        // Save serial numbers back to the selected material row
        oMainModel.setProperty(
          this._selectedPath + "/SerialNumbers",
          oDialogModel.getProperty("/SerialNumbers"),
        );

        // Refresh the model
        oMainModel.refresh(true);

        sap.m.MessageToast.show("Serial Numbers Saved Successfully");

        this._oSerialDialog.close();
      },
      onCloseSerial: function () {
        this._oSerialDialog.close();
      },
      onDeleteSerial: function (oEvent) {
        // Get the row selected in the dialog table
        var oItem = oEvent.getSource().getParent();

        // Get binding context of dialog model
        var oContext = oItem.getBindingContext("dialog");

        // Path example: /SerialNumbers/1
        var sPath = oContext.getPath();

        // Extract index
        var iIndex = parseInt(sPath.split("/")[2], 10);

        // Dialog model
        var oModel = this._oSerialDialog.getModel("dialog");

        // Get serial number array
        var aSerials = oModel.getProperty("/SerialNumbers");

        // Remove selected serial number
        aSerials.splice(iIndex, 1);

        // Refresh model
        oModel.setProperty("/SerialNumbers", aSerials);

        sap.m.MessageToast.show("Serial Number Deleted");
      },
      onAddMaterialTransport: function () {
        var oModel = this.getView().getModel();

        var sAction = this.byId("idAction").getValue();

        var sPath = "";

        if (sAction === "A09") {
          sPath = "/TransferMaterials";
        }

        var aMaterials = oModel.getProperty(sPath);

        oModel.setProperty(sPath, aMaterials);

        var aData = oModel.getProperty(sPath);

        aData.push({
          Material: this.byId("idMaterial").getValue(),
          MaterialDesc: this.byId("idMaterialDesc").getValue(),

          BillofLoading: this.byId("idBillofLoading").getValue(),
          Quantity: this.byId("idQty").getValue(),
          Plant: this.byId("idPlant").getValue(),
          StorageLocation: this.byId("idStorage").getValue(),
          Text: this.byId("idText").getValue(),
          ProfitCenter: this.byId("idProfitCenter").getValue(),
          SerialNumbers: [],
        });

        oModel.setProperty(sPath, aData);
      }, onPoDetails: function () {

        var sAction = this.byId("idAction").getValue();
        var oModel = this.getView().getModel();

        if (sAction === "A07") {

          // Goods Receipt PO Items
          var aPOItems = [
            {
              Material: "MAT001",
              Quantity: "10",
              Plant: "1000",
              StorageLocation: "0001",
              Text: "Goods Receipt",
              GLAccount: "400000",
              CostCenter: "CC100",
              SerialNumbers: []
            },
            {
              Material: "MAT002",
              Quantity: "20",
              Plant: "1000",
              StorageLocation: "0002",
              Text: "Goods Receipt",
              GLAccount: "400000",
              CostCenter: "CC100",
              SerialNumbers: []
            }
          ];

          oModel.setProperty("/ReceiptMaterials", aPOItems);

        } else if (sAction === "A09") {

          // Transfer Posting PO Items
          var aTransferItems = [
            {
              Material: "MAT101",
              MaterialDesc: "Motor",
              item: "10",
              Quantity: "5",
              Plant: "1000",
              StorageLocation: "0001",
              Text: "Transfer Posting",
              ProfitCenter: "PC100",
              SerialNumbers: []
            },
            {
              Material: "MAT102",
              MaterialDesc: "Pump",
              item: "20",
              Quantity: "8",
              Plant: "1000",
              StorageLocation: "0002",
              Text: "Transfer Posting",
              ProfitCenter: "PC100",
              SerialNumbers: []
            }
          ];

          oModel.setProperty("/TransferMaterials", aTransferItems);
        }

        sap.m.MessageToast.show("PO Details Loaded");
      },
      onMaterialIssue: function () {
        var oModel = this.getView().getModel();

        var sAction = this.byId("idAction").getValue();

        if (sAction !== "A08") {
          MessageToast.show("Please select Action A08");
          return;
        }

        var aData = oModel.getProperty("/IssueMaterials");

        aData.push({
          Material: this.byId("idMaterial").getValue(),
          MaterialDesc: this.byId("idMaterialDesc").getValue(),
          BillofLoading: this.byId("idBillofLoading").getValue(),
          Quantity: this.byId("idQty").getValue(),
          Plant: this.byId("idPlant").getValue(),
          StorageLocation: this.byId("idStorage").getValue(),
          Text: this.byId("idText").getValue(),
          ProfitCenter: this.byId("idProfitCenter").getValue(),
          SerialNumbers: [],
        });

        oModel.setProperty("/IssueMaterials", aData);

        MessageToast.show("Material Added Successfully");
      },
    });
  },
);
