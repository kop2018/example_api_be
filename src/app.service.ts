import { Injectable } from '@nestjs/common';
import { REWARD_DISTRIBUTION_ABI } from './reward_distribution';
import { encodeFunctionData, parseUnits } from 'viem';

@Injectable()
export class AppService {
  async getPrepare(fromAddress: any, instructions: any) {
    const url = 'https://api.biconomy.io/v1/mee/prepare7702';

    const requestBody = {
      type: 'eoa-7702',
      fromAddress,
      instructions,
      lowerBoundTimestamp: 1710000000,
      upperBoundTimestamp: 1710003600,
      delegate: true,
    };

    const options = {
      method: 'POST',
      headers: {
        'X-API-Key': process.env.BICONOMY_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    };

    try {
      const response = await fetch(url, options);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async getQuote(authorization: any, instructions: any, fromAddress: string) {
    const auth = typeof authorization === 'string' ? JSON.parse(authorization) : authorization;
    const instr = typeof instructions === 'string' ? JSON.parse(instructions) : instructions;

    const requestData = {
      type: 'eoa-7702',
      fromAddress,
      instructions: instr,
      lowerBoundTimestamp: 1710000000,
      upperBoundTimestamp: 1710003600,
      delegate: true,
      authorization: auth,
    };

    const url = 'https://api.biconomy.io/v1/mee/quote';
    const options = {
      method: 'POST',
      headers: {
        'X-API-Key': process.env.BICONOMY_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestData),
    };

    try {
      const response = await fetch(url, options);
      const data = await response.json();
      return data;
    } catch (error) {
      throw error;
    }
  }

  async buildInstructions(args: any) {
    const proofs = [
      {
        epoch: 3,
        amount: 0.001,
        merkleProof: [
          '0xa86d54e9aab41ae5e520ff0062ff1b4cbd0b2192bb01080a058bb170d84e6457',
        ],
        token: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
      },
    ];

    const proof = proofs[0];
    // const encodedCalls = proofs.map((proof) => {
    //   const decimals = 6;

    //   return encodeFunctionData({
    //     abi: REWARD_DISTRIBUTION_ABI,
    //     functionName: 'claim',
    //     args: [
    //       BigInt(proof.epoch),
    //       parseUnits(proof.amount.toString(), decimals),
    //       proof.merkleProof as `0x${string}`[],
    //     ],
    //   });
    // });

    // console.log(encodedCalls);
    console.log('proof.merkleProof', proof.merkleProof);

    const requestBody = {
      functionSignature:
        'function claim(uint256 epoch,uint256 amount, bytes32[] merkleProof)',
      args: [
        proof.epoch.toString(), // uint256
        parseUnits(proof.amount.toString(), 6).toString(), // uint256
        proof.merkleProof, // bytes32[] - array of hex strings with 0x prefix
      ],
      to: '0xe79f1C4b116E16429fFa1e1884A55083bE03466C',
      chainId: 8453,
      value: '0',
    };

    console.log('Request body:', JSON.stringify(requestBody, null, 2));

    const harvestInstruction = await fetch(
      'https://api.biconomy.io/v1/instructions/build',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.BICONOMY_API_KEY,
        },
        body: JSON.stringify(requestBody),
      },
    );

    try {
      const data = await harvestInstruction.json();
      console.log(data);
      return data;
    } catch (error) {
      throw error;
    }
  }

  async composeInstructions(data: any) {
    const url = 'https://api.biconomy.io/v1/instructions/compose';
    const payload = Array.isArray(data) ? data : [data];
    const options = {
      method: 'POST',
      headers: {
        'X-API-Key': process.env.BICONOMY_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    };

    try {
      const response = await fetch(url, options);
      const responseData = await response.json();
      console.log('Compose response:', responseData);
      return responseData;
    } catch (error) {
      console.error('Compose error:', error);
      throw error;
    }
  }
}
